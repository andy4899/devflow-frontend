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
  onInputChange: (val: string) => void
  onGenerate: () => void
  onNext: () => void
  onCopy: () => void
}

export default function StepPanel({
  step, state, prevOutput, isLast,
  onInputChange, onGenerate, onNext, onCopy,
}: Props) {
  const outputRef = useRef<HTMLDivElement>(null)
  const isLoading = state.status === 'loading'
  const isDone = state.status === 'done'
  const isError = state.status === 'error' || (state.status === 'done' && !state.output)

  useEffect(() => {
    if (outputRef.current && isLoading) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight
    }
  }, [state.output, isLoading])

  const showPrevToggle = step.needsPrev && prevOutput

  return (
    <div className="flex flex-col h-full">
      {/* Step header */}
      <div className="flex items-start gap-3 mb-5">
        <div className="flex-1">
          <h2 className="text-xl font-bold text-gray-900">{step.label}</h2>
          <p className="text-sm text-gray-500 mt-0.5">{step.description}</p>
        </div>
        {isDone && (
          <button
            onClick={onCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-500 hover:text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            <span>📋</span> 复制输出
          </button>
        )}
      </div>

      {/* Input area */}
      <div className="mb-4">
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
              ? '用几句话描述你要做的功能，例如：做一个用户登录功能，支持账号密码登录，错误 3 次锁定账号'
              : step.needsPrev ? '点击"使用上一步输出"自动填充，或手动粘贴内容' : ''
          }
          disabled={isLoading}
          className="w-full h-28 px-3.5 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-800 resize-none focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent placeholder:text-gray-400 disabled:opacity-60 transition"
        />
      </div>

      {/* Generate button */}
      <div className="mb-5">
        <button
          onClick={onGenerate}
          disabled={isLoading || !state.input.trim()}
          className="w-full py-2.5 bg-violet-600 hover:bg-violet-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm hover:shadow-md"
        >
          {isLoading ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              AI 生成中…
            </>
          ) : (
            <>✨ {isDone ? '重新生成' : '开始生成'}</>
          )}
        </button>
      </div>

      {/* Output area */}
      {(state.output || isLoading) && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">生成结果</span>
            {isLoading && (
              <span className="text-xs text-violet-500 font-medium flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-violet-500 rounded-full animate-pulse" />
                流式输出中
              </span>
            )}
            {isError && <span className="text-xs text-red-500">生成失败，请重试（可能是 API 额度不足）</span>}
          </div>
          <div
            ref={outputRef}
            className="flex-1 overflow-y-auto bg-white border border-gray-200 rounded-xl p-4 min-h-64"
          >
            <div className={`markdown-body text-sm ${isLoading && !state.output ? '' : ''}`}>
              {state.output ? (
                <div className={isLoading ? 'cursor-blink' : ''}>
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {state.output}
                  </ReactMarkdown>
                </div>
              ) : isLoading ? (
                <div className="flex items-center gap-2 text-gray-400 text-sm">
                  <span className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Next step button */}
      {isDone && !isLast && (
        <div className="mt-4 flex justify-end">
          <button
            onClick={onNext}
            className="px-5 py-2 bg-gray-900 hover:bg-gray-700 text-white text-sm font-medium rounded-xl transition-colors flex items-center gap-2"
          >
            下一步 →
          </button>
        </div>
      )}
    </div>
  )
}
