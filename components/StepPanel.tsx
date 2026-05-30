'use client'

import { useRef, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { StepConfig, StepState } from '@/lib/types'

interface Props {
  step: StepConfig
  state: StepState
  prevOutput: string
  isLast: boolean
  outputDir: string
  onInputChange: (val: string) => void
  onModifyInputChange: (val: string) => void
  onGenerate: () => void
  onModify: () => void
  onNext: () => void
  onCopy: () => void
  onWriteFiles: () => void
}

const CODE_STEPS = new Set(['backend_code', 'frontend_code', 'unit_test'])

export default function StepPanel({
  step, state, prevOutput, isLast, outputDir,
  onInputChange, onModifyInputChange,
  onGenerate, onModify, onNext, onCopy, onWriteFiles,
}: Props) {
  const outputRef = useRef<HTMLDivElement>(null)
  const isLoading = state.status === 'loading'
  const isDone = state.status === 'done'
  const showPrevToggle = step.needsPrev && prevOutput

  useEffect(() => {
    if (outputRef.current && isLoading) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight
    }
  }, [state.output, isLoading])

  return (
    <div className="flex flex-col gap-4">
      {/* Step header */}
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <h2 className="text-xl font-bold text-gray-900">{step.label}</h2>
          <p className="text-sm text-gray-500 mt-0.5">{step.description}</p>
        </div>
        {isDone && (
          <button
            onClick={onCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-500 hover:text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            📋 复制
          </button>
        )}
      </div>

      {/* Input */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium text-gray-700">
            {step.type === 'requirements' ? '描述你的需求' : '输入内容'}
          </label>
          {showPrevToggle && (
            <button
              onClick={() => onInputChange(prevOutput)}
              className="text-xs text-violet-600 hover:text-violet-700 font-medium"
            >
              ↑ 使用上一步输出
            </button>
          )}
        </div>
        <textarea
          value={state.input}
          onChange={(e) => onInputChange(e.target.value)}
          placeholder={
            step.type === 'requirements'
              ? '用几句话描述你要做的功能…'
              : step.needsPrev ? '点击"使用上一步输出"自动填充，或手动粘贴内容' : ''
          }
          disabled={isLoading}
          className="w-full h-28 px-3.5 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-800 resize-none focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent placeholder:text-gray-400 disabled:opacity-60"
        />
      </div>

      {/* Generate button */}
      <button
        onClick={onGenerate}
        disabled={isLoading || !state.input.trim()}
        className="w-full py-2.5 bg-violet-600 hover:bg-violet-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm"
      >
        {isLoading ? (
          <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />AI 生成中…</>
        ) : (
          <>✨ {isDone ? '重新生成' : '开始生成'}</>
        )}
      </button>

      {/* Output */}
      {(state.output || isLoading) && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">生成结果</span>
            {isLoading && (
              <span className="text-xs text-violet-500 flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-violet-500 rounded-full animate-pulse" />流式输出中
              </span>
            )}
          </div>
          <div
            ref={outputRef}
            className="overflow-y-auto bg-white border border-gray-200 rounded-xl p-4 max-h-[480px] min-h-48"
          >
            <div className="markdown-body text-sm">
              {state.output ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{state.output}</ReactMarkdown>
              ) : (
                <div className="flex items-center gap-2 text-gray-400 text-sm">
                  <span className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              )}
            </div>
          </div>

          {/* 写入文件按钮（仅代码步骤） */}
          {isDone && CODE_STEPS.has(step.type) && (
            <button
              onClick={onWriteFiles}
              disabled={!outputDir}
              title={outputDir ? `写入 ${outputDir}` : '请先在项目设置里填写代码输出目录'}
              className="flex items-center justify-center gap-2 w-full py-2 text-sm font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl border border-emerald-200 transition-colors"
            >
              💾 写入文件{outputDir ? `（${outputDir.split('/').pop()}）` : '（未设置目录）'}
            </button>
          )}

          {/* 修改意见区 */}
          {isDone && (
            <div className="border border-gray-200 rounded-xl p-4 bg-gray-50 flex flex-col gap-3">
              <p className="text-sm font-medium text-gray-700">有修改意见？</p>
              <textarea
                value={state.modifyInput}
                onChange={(e) => onModifyInputChange(e.target.value)}
                placeholder="描述你想改什么，如：把 F2 改成支持批量操作、把 ORM 换成 MyBatis-Plus…"
                className="w-full h-20 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 resize-none focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent placeholder:text-gray-400"
              />
              <button
                onClick={onModify}
                disabled={!state.modifyInput.trim() || isLoading}
                className="self-end px-5 py-2 bg-violet-600 hover:bg-violet-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
              >
                按此修改 →
              </button>
            </div>
          )}
        </div>
      )}

      {/* Next step */}
      {isDone && !isLast && (
        <div className="flex justify-end">
          <button
            onClick={onNext}
            className="px-5 py-2 bg-gray-900 hover:bg-gray-700 text-white text-sm font-medium rounded-xl transition-colors"
          >
            下一步 →
          </button>
        </div>
      )}
    </div>
  )
}
