'use client'

import { useState, useCallback } from 'react'
import { STEPS, StepType, StepState, TechStack } from '@/lib/types'
import { generateStream } from '@/lib/api'
import StepPanel from '@/components/StepPanel'
import TechStackModal from '@/components/TechStackModal'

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

const DEFAULT_STATE: StepState = { input: '', output: '', status: 'idle' }

export default function Home() {
  const [projectName, setProjectName] = useState('')
  const [activeStep, setActiveStep] = useState(0)
  const [stack, setStack] = useState<TechStack>(DEFAULT_STACK)
  const [showStackModal, setShowStackModal] = useState(false)
  const [steps, setSteps] = useState<StepState[]>(STEPS.map(() => ({ ...DEFAULT_STATE })))
  const [copied, setCopied] = useState(false)

  const updateStep = useCallback((index: number, patch: Partial<StepState>) => {
    setSteps((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)))
  }, [])

  const handleGenerate = useCallback(async () => {
    const stepConfig = STEPS[activeStep]
    const stepState = steps[activeStep]
    if (!stepState.input.trim()) return

    updateStep(activeStep, { output: '', status: 'loading' })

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
      () => updateStep(activeStep, { status: 'done' }),
      (msg) => updateStep(activeStep, { output: `❌ 错误：${msg}`, status: 'error' }),
    )
  }, [activeStep, steps, stack, projectName, updateStep])

  const handleNext = useCallback(() => {
    const nextIndex = activeStep + 1
    if (nextIndex < STEPS.length) {
      // Pre-fill next step's input with current output
      const currentOutput = steps[activeStep].output
      setSteps((prev) =>
        prev.map((s, i) => (i === nextIndex ? { ...s, input: currentOutput } : s))
      )
      setActiveStep(nextIndex)
    }
  }, [activeStep, steps])

  const handleCopy = useCallback(async () => {
    const output = steps[activeStep].output
    if (!output) return
    await navigator.clipboard.writeText(output)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [activeStep, steps])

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
          <button
            onClick={() => setShowStackModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            ⚙️ 技术栈设置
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
            {STEPS.map((step, i) => {
              const isActive = i === activeStep
              const isDone = steps[i].status === 'done'
              return (
                <button
                  key={step.type}
                  onClick={() => setActiveStep(i)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all ${
                    isActive
                      ? 'bg-violet-50 text-violet-700'
                      : isDone
                      ? 'text-gray-600 hover:bg-gray-50'
                      : 'text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  <span
                    className={`flex-none w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${getStepColor(i)}`}
                  >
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
              {steps.filter((s) => s.status === 'done').length} / {STEPS.length} 步完成
            </div>
            <div className="mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-violet-500 rounded-full transition-all duration-500"
                style={{ width: `${(steps.filter((s) => s.status === 'done').length / STEPS.length) * 100}%` }}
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
              isLast={activeStep === STEPS.length - 1}
              onInputChange={(val) => updateStep(activeStep, { input: val })}
              onGenerate={handleGenerate}
              onNext={handleNext}
              onCopy={handleCopy}
            />
          </div>
        </main>
      </div>

      {showStackModal && (
        <TechStackModal
          stack={stack}
          onChange={setStack}
          onClose={() => setShowStackModal(false)}
        />
      )}
    </div>
  )
}
