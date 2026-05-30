'use client'

import { useState, useCallback, useEffect } from 'react'
import { STEPS, StepType, StepState, TechStack, WorkflowConfig, DEFAULT_WORKFLOW, getVisibleSteps } from '@/lib/types'
import { generateStream, fetchUserInfo, writeFiles, AuthError, UsageLimitError } from '@/lib/api'
import { getToken, getUser, clearAuth, StoredUser } from '@/lib/auth'
import StepPanel from '@/components/StepPanel'
import TechStackModal from '@/components/TechStackModal'
import LoginModal from '@/components/LoginModal'

const DEFAULT_STACK: TechStack = {
  backendLang: 'Java',
  backendFramework: 'Spring Boot',
  jdkVersion: '17',
  springbootVersion: '2.7.18',
  buildTool: 'Maven',
  database: 'MySQL',
  orm: 'MyBatis',
  frontendLang: 'TypeScript',
  frontendFramework: 'React + Next.js',
  extraRequirements: '',
}

const DEFAULT_STATE: StepState = { input: '', output: '', status: 'idle', modifyInput: '' }

export default function Home() {
  const [user, setUser] = useState<StoredUser | null>(null)
  const [remaining, setRemaining] = useState<number>(-1)
  const [showLogin, setShowLogin] = useState(false)
  const [showUpgrade, setShowUpgrade] = useState(false)
  const [upgradeMsg, setUpgradeMsg] = useState('')

  const [projectName, setProjectName] = useState('')
  const [activeStep, setActiveStep] = useState(0)
  const [stack, setStack] = useState<TechStack>(DEFAULT_STACK)
  const [workflow, setWorkflow] = useState<WorkflowConfig>(DEFAULT_WORKFLOW)
  const [outputDir, setOutputDir] = useState('')
  const [showStackModal, setShowStackModal] = useState(false)
  const [showLangAlert, setShowLangAlert] = useState(false)
  const [writeResult, setWriteResult] = useState<{ written: string[]; failed: string[] } | null>(null)
  const [steps, setSteps] = useState<StepState[]>(STEPS.map(() => ({ ...DEFAULT_STATE })))

  const visibleSteps = getVisibleSteps(workflow)
  const [copied, setCopied] = useState(false)

  // 初始化：检查登录状态
  useEffect(() => {
    const stored = getUser()
    if (stored && getToken()) {
      setUser(stored)
      fetchUserInfo()
        .then((info) => setRemaining(info.remaining))
        .catch(() => { clearAuth(); setShowLogin(true) })
    } else {
      setShowLogin(true)
    }
  }, [])

  const handleLoginSuccess = useCallback((loggedInUser: StoredUser) => {
    setUser(loggedInUser)
    setShowLogin(false)
    fetchUserInfo().then((info) => setRemaining(info.remaining)).catch(() => {})
  }, [])

  const handleLogout = useCallback(() => {
    clearAuth()
    setUser(null)
    setRemaining(-1)
    setShowLogin(true)
    setSteps(STEPS.map(() => ({ ...DEFAULT_STATE })))
    setActiveStep(0)
  }, [])

  const updateStep = useCallback((index: number, patch: Partial<StepState>) => {
    setSteps((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)))
  }, [])

  // 语言未填时强制弹窗的步骤
  const NEEDS_LANG = new Set(['backend_code', 'unit_test', 'test_case', 'table', 'overview', 'detail'])
  const NEEDS_FRONTEND_LANG = new Set(['frontend_code'])

  const handleGenerate = useCallback(async () => {
    const stepConfig = STEPS[activeStep]
    const stepState = steps[activeStep]
    if (!stepState.input.trim()) return

    // 语言检查
    if (NEEDS_LANG.has(stepConfig.type) && !stack.backendLang) {
      setShowLangAlert(true); return
    }
    if (NEEDS_FRONTEND_LANG.has(stepConfig.type) && !stack.frontendLang) {
      setShowLangAlert(true); return
    }

    updateStep(activeStep, { output: '', status: 'loading' })

    try {
      await generateStream(
        {
          stepType: stepConfig.type as StepType,
          userInput: stepConfig.type === 'requirements' ? stepState.input : undefined,
          prevOutput: stepConfig.type !== 'requirements' ? stepState.input : undefined,
          projectName,
          ...stack,
        },
        (text) => {
          setSteps((prev) =>
            prev.map((s, i) => (i === activeStep ? { ...s, output: s.output + text } : s))
          )
        },
        () => {
          updateStep(activeStep, { status: 'done' })
          // 刷新用量
          fetchUserInfo().then((info) => setRemaining(info.remaining)).catch(() => {})
        },
        (msg) => updateStep(activeStep, { output: `❌ 错误：${msg}`, status: 'error' }),
      )
    } catch (e) {
      if (e instanceof AuthError) {
        updateStep(activeStep, { status: 'idle' })
        setShowLogin(true)
      } else if (e instanceof UsageLimitError) {
        updateStep(activeStep, { status: 'idle' })
        setUpgradeMsg(e.message)
        setShowUpgrade(true)
      }
    }
  }, [activeStep, steps, stack, projectName, updateStep])

  const handleNext = useCallback(() => {
    // 找当前步骤在 visibleSteps 中的位置，跳到下一个可见步骤
    const currentType = STEPS[activeStep].type
    const visIdx = visibleSteps.findIndex((s) => s.type === currentType)
    const nextVisible = visibleSteps[visIdx + 1]
    if (!nextVisible) return
    const nextIndex = STEPS.findIndex((s) => s.type === nextVisible.type)
    if (nextIndex < 0) return
    const currentOutput = steps[activeStep].output
    setSteps((prev) =>
      prev.map((s, i) => (i === nextIndex ? { ...s, input: currentOutput } : s))
    )
    setActiveStep(nextIndex)
  }, [activeStep, steps, visibleSteps])

  const handleModify = useCallback(async () => {
    const stepConfig = STEPS[activeStep]
    const stepState = steps[activeStep]
    if (!stepState.modifyInput.trim()) return

    updateStep(activeStep, { output: '', status: 'loading' })

    try {
      await generateStream(
        {
          stepType: stepConfig.type as StepType,
          prevOutput: stepState.output || stepState.input,
          modifyRequest: stepState.modifyInput,
          projectName,
          ...stack,
        },
        (text) => setSteps((prev) => prev.map((s, i) => i === activeStep ? { ...s, output: s.output + text } : s)),
        () => {
          updateStep(activeStep, { status: 'done', modifyInput: '' })
          fetchUserInfo().then((info) => setRemaining(info.remaining)).catch(() => {})
        },
        (msg) => updateStep(activeStep, { output: `❌ 错误：${msg}`, status: 'error' }),
      )
    } catch (e) {
      if (e instanceof AuthError) { updateStep(activeStep, { status: 'idle' }); setShowLogin(true) }
      else if (e instanceof UsageLimitError) { updateStep(activeStep, { status: 'idle' }); setUpgradeMsg((e as Error).message); setShowUpgrade(true) }
    }
  }, [activeStep, steps, stack, projectName, updateStep])

  const handleWriteFiles = useCallback(async () => {
    const output = steps[activeStep].output
    if (!output || !outputDir) return
    try {
      const result = await writeFiles(outputDir, output)
      setWriteResult(result)
    } catch (e) {
      alert('写入失败：' + (e instanceof Error ? e.message : '未知错误'))
    }
  }, [activeStep, steps, outputDir])

  const handleCopy = useCallback(async () => {
    const output = steps[activeStep].output
    if (!output) return
    await navigator.clipboard.writeText(output)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [activeStep, steps])

  const isLastVisible = visibleSteps[visibleSteps.length - 1]?.type === STEPS[activeStep]?.type

  const getStepIcon = (index: number) => {
    const s = steps[index]
    if (s.status === 'done') return '✓'
    if (s.status === 'loading') return '…'
    if (index === activeStep) return '▶'
    return String(index + 1)
  }

  const getStepColor = (index: number) => {
    const s = steps[index]
    if (index === activeStep) return 'bg-violet-600 text-white'
    if (s.status === 'done') return 'bg-emerald-500 text-white'
    if (s.status === 'loading') return 'bg-violet-300 text-white animate-pulse'
    return 'bg-gray-100 text-gray-500'
  }

  return (
    <div className="h-screen flex flex-col bg-[#f8f9fc]">
      {/* Header */}
      <header className="flex-none h-14 bg-white border-b border-gray-200 flex items-center px-5 gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-violet-600 rounded-lg flex items-center justify-center">
            <span className="text-white text-xs font-bold">D</span>
          </div>
          <span className="font-bold text-gray-900 text-base">DevFlow</span>
          <span className="text-gray-300 mx-1">|</span>
        </div>

        <input
          type="text"
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          placeholder="项目名称（选填）"
          className="flex-1 max-w-xs px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent placeholder:text-gray-400"
        />

        <div className="ml-auto flex items-center gap-3">
          {copied && <span className="text-xs text-emerald-600 font-medium">已复制！</span>}

          {user && (
            <>
              {remaining >= 0 && (
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${remaining === 0 ? 'bg-red-50 text-red-500' : 'bg-gray-100 text-gray-500'}`}>
                  剩余 {remaining} 次
                </span>
              )}
              {remaining === -1 && (
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-violet-50 text-violet-600">
                  Pro ∞
                </span>
              )}
              <span className="text-xs text-gray-400">{user.email}</span>
              <button
                onClick={handleLogout}
                className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
              >
                退出
              </button>
            </>
          )}

          <button
            onClick={() => setShowStackModal(true)}
            className="flex items-center gap-2 px-3.5 py-1.5 text-sm font-medium border border-violet-200 bg-violet-50 hover:bg-violet-100 text-violet-700 rounded-lg transition-colors"
          >
            <span className="text-xs">⚙️</span>
            <span>{stack.backendLang || '选择语言'}</span>
            {stack.backendFramework && <span className="text-violet-400">·</span>}
            {stack.backendFramework && <span>{stack.backendFramework}</span>}
            {stack.jdkVersion && <span className="text-violet-400 text-xs">JDK{stack.jdkVersion}</span>}
            {stack.database && <span className="text-violet-400">·</span>}
            {stack.database && <span>{stack.database}</span>}
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside className="flex-none w-52 bg-white border-r border-gray-200 flex flex-col py-4 overflow-y-auto">
          <div className="px-4 mb-3">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">开发流程</span>
          </div>
          <nav className="flex flex-col gap-0.5 px-2">
            {visibleSteps.map((step) => {
              const i = STEPS.findIndex((s) => s.type === step.type)
              const isActive = i === activeStep
              const isDone = steps[i].status === 'done'
              return (
                <button
                  key={step.type}
                  onClick={() => setActiveStep(i)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all ${
                    isActive ? 'bg-violet-50 text-violet-700' : isDone ? 'text-gray-600 hover:bg-gray-50' : 'text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  <span className={`flex-none w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${getStepColor(i)}`}>
                    {getStepIcon(i)}
                  </span>
                  <span className={`text-sm font-medium ${isActive ? 'text-violet-700' : ''}`}>
                    {step.label}
                  </span>
                </button>
              )
            })}
          </nav>

          <div className="mt-auto px-4 pt-4 border-t border-gray-100">
            <div className="text-xs text-gray-400">
              {visibleSteps.filter((s) => steps[STEPS.findIndex((x) => x.type === s.type)].status === 'done').length} / {visibleSteps.length} 步完成
            </div>
            <div className="mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-violet-500 rounded-full transition-all duration-500"
                style={{ width: `${(visibleSteps.filter((s) => steps[STEPS.findIndex((x) => x.type === s.type)].status === 'done').length / visibleSteps.length) * 100}%` }}
              />
            </div>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-3xl mx-auto h-full">
            <StepPanel
              step={STEPS[activeStep]}
              state={steps[activeStep]}
              prevOutput={activeStep > 0 ? steps[activeStep - 1].output : ''}
              isLast={isLastVisible}
              outputDir={outputDir}
              onInputChange={(val) => updateStep(activeStep, { input: val })}
              onModifyInputChange={(val) => updateStep(activeStep, { modifyInput: val })}
              onGenerate={handleGenerate}
              onModify={handleModify}
              onNext={handleNext}
              onCopy={handleCopy}
              onWriteFiles={handleWriteFiles}
            />
          </div>
        </main>
      </div>

      {showStackModal && (
        <TechStackModal
          stack={stack} onChange={setStack}
          workflow={workflow} onWorkflowChange={setWorkflow}
          outputDir={outputDir} onOutputDirChange={setOutputDir}
          onClose={() => setShowStackModal(false)}
        />
      )}

      {/* 语言未填强制弹窗 */}
      {showLangAlert && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm mx-4 p-7 text-center">
            <div className="text-3xl mb-3">⚙️</div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">请先设置技术栈</h3>
            <p className="text-sm text-gray-500 mb-5">生成代码前需要告诉 AI 你用什么语言和框架</p>
            <button
              onClick={() => { setShowLangAlert(false); setShowStackModal(true) }}
              className="w-full py-2.5 bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold rounded-xl"
            >
              去设置技术栈
            </button>
          </div>
        </div>
      )}

      {/* 写入文件结果 */}
      {writeResult && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm mx-4 p-7">
            <h3 className="text-lg font-bold text-gray-900 mb-4">写入完成</h3>
            {writeResult.written.length > 0 && (
              <div className="mb-3">
                <p className="text-sm font-medium text-emerald-600 mb-1">✓ 成功写入 {writeResult.written.length} 个文件</p>
                <ul className="text-xs text-gray-500 space-y-0.5 max-h-32 overflow-y-auto">
                  {writeResult.written.map((f) => <li key={f}>{f}</li>)}
                </ul>
              </div>
            )}
            {writeResult.failed.length > 0 && (
              <div className="mb-3">
                <p className="text-sm font-medium text-red-500 mb-1">✗ 失败 {writeResult.failed.length} 个</p>
                <ul className="text-xs text-gray-500 space-y-0.5">
                  {writeResult.failed.map((f) => <li key={f}>{f}</li>)}
                </ul>
              </div>
            )}
            <button
              onClick={() => setWriteResult(null)}
              className="w-full mt-3 py-2 bg-gray-900 hover:bg-gray-700 text-white text-sm font-medium rounded-xl"
            >
              关闭
            </button>
          </div>
        </div>
      )}

      {showLogin && <LoginModal onSuccess={handleLoginSuccess} />}

      {/* 用量超限提示 */}
      {showUpgrade && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm mx-4 p-8 text-center">
            <div className="text-4xl mb-4">🚀</div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">免费次数已用完</h3>
            <p className="text-sm text-gray-500 mb-6">{upgradeMsg}</p>
            <div className="flex flex-col gap-3">
              <a
                href="https://work.weixin.qq.com/kfid/xxx"
                className="w-full py-2.5 bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold rounded-xl transition-colors text-center block"
                onClick={() => setShowUpgrade(false)}
              >
                联系升级 Pro（¥59/月）
              </a>
              <button
                onClick={() => setShowUpgrade(false)}
                className="text-sm text-gray-400 hover:text-gray-600"
              >
                下个月再来
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
