'use client'

import { TechStack, WorkflowConfig } from '@/lib/types'

interface Props {
  stack: TechStack
  onChange: (stack: TechStack) => void
  workflow: WorkflowConfig
  onWorkflowChange: (w: WorkflowConfig) => void
  outputDir: string
  onOutputDirChange: (dir: string) => void
  onClose: () => void
}

const BACKEND_FIELDS: { key: keyof TechStack; label: string; placeholder: string; options?: string[] }[] = [
  { key: 'backendLang', label: '后端语言', placeholder: '如 Java', options: ['Java', 'Python', 'Go', 'Node.js', 'PHP'] },
  { key: 'backendFramework', label: '后端框架', placeholder: '如 Spring Boot', options: ['Spring Boot', 'Django', 'FastAPI', 'Gin', 'Express', 'Laravel'] },
  { key: 'jdkVersion', label: 'JDK 版本', placeholder: '如 17', options: ['8', '11', '17', '21'] },
  { key: 'springbootVersion', label: 'Spring Boot 版本', placeholder: '如 2.7.18', options: ['2.7.18', '3.2.0', '3.3.0'] },
  { key: 'buildTool', label: '构建工具', placeholder: '如 Maven', options: ['Maven', 'Gradle'] },
  { key: 'database', label: '数据库', placeholder: '如 MySQL', options: ['MySQL', 'PostgreSQL', 'Oracle', 'SQLite', 'MongoDB'] },
  { key: 'orm', label: 'ORM', placeholder: '如 MyBatis', options: ['MyBatis', 'MyBatis-Plus', 'JPA/Hibernate', 'GORM', 'Prisma'] },
]

const FRONTEND_FIELDS: { key: keyof TechStack; label: string; placeholder: string; options?: string[] }[] = [
  { key: 'frontendLang', label: '前端语言', placeholder: '如 TypeScript', options: ['TypeScript', 'JavaScript'] },
  { key: 'frontendFramework', label: '前端框架', placeholder: '如 React + Next.js', options: ['React + Next.js', 'Vue 3', 'React', 'Angular', 'Nuxt.js'] },
]

function FieldRow({ field, value, onUpdate }: {
  field: { key: keyof TechStack; label: string; placeholder: string; options?: string[] }
  value: string
  onUpdate: (v: string) => void
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">{field.label}</label>
      {field.options ? (
        <div className="relative">
          <select
            value={value}
            onChange={(e) => onUpdate(e.target.value)}
            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent appearance-none pr-8"
          >
            <option value="">不指定</option>
            {field.options.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs">▼</span>
        </div>
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onUpdate(e.target.value)}
          placeholder={field.placeholder}
          className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent placeholder:text-gray-400"
        />
      )}
    </div>
  )
}

export default function TechStackModal({ stack, onChange, workflow, onWorkflowChange, outputDir, onOutputDirChange, onClose }: Props) {
  const update = (key: keyof TechStack, value: string) => onChange({ ...stack, [key]: value })
  const setW = (patch: Partial<WorkflowConfig>) => onWorkflowChange({ ...workflow, ...patch })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <div>
            <h2 className="text-lg font-bold text-gray-900">项目设置</h2>
            <p className="text-xs text-gray-500 mt-0.5">设置一次，所有步骤自动使用</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors">✕</button>
        </div>

        <div className="p-6 flex flex-col gap-6">

          {/* ── 工作流配置 ── */}
          <section>
            <h3 className="text-sm font-semibold text-gray-700 mb-3">生成哪些代码</h3>
            <div className="flex gap-2 mb-4">
              {([
                { label: '仅后端', b: true, f: false },
                { label: '仅前端', b: false, f: true },
                { label: '前后端', b: true, f: true },
              ] as const).map(({ label, b, f }) => {
                const active = workflow.includeBackend === b && workflow.includeFrontend === f
                return (
                  <button
                    key={label}
                    onClick={() => setW({ includeBackend: b, includeFrontend: f })}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      active ? 'bg-violet-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>

            {workflow.includeBackend && (
              <div>
                <p className="text-xs text-gray-500 mb-2">后端可选步骤</p>
                <div className="flex gap-4">
                  {([
                    { key: 'includeOverview' as const, label: '概要设计' },
                    { key: 'includeDetail' as const, label: '详细设计' },
                  ]).map(({ key, label }) => (
                    <label key={key} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={workflow[key]}
                        onChange={(e) => setW({ [key]: e.target.checked })}
                        className="w-4 h-4 accent-violet-600"
                      />
                      <span className="text-sm text-gray-700">{label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* ── 后端技术栈 ── */}
          {workflow.includeBackend && (
            <section>
              <h3 className="text-sm font-semibold text-gray-700 mb-3">后端技术栈</h3>
              <div className="grid grid-cols-2 gap-4">
                {BACKEND_FIELDS.map((f) => (
                  <FieldRow key={f.key} field={f} value={stack[f.key]} onUpdate={(v) => update(f.key, v)} />
                ))}
              </div>
            </section>
          )}

          {/* ── 前端技术栈 ── */}
          {workflow.includeFrontend && (
            <section>
              <h3 className="text-sm font-semibold text-gray-700 mb-3">前端技术栈</h3>
              <div className="grid grid-cols-2 gap-4">
                {FRONTEND_FIELDS.map((f) => (
                  <FieldRow key={f.key} field={f} value={stack[f.key]} onUpdate={(v) => update(f.key, v)} />
                ))}
              </div>
            </section>
          )}

          {/* ── 代码输出目录 ── */}
          <section>
            <h3 className="text-sm font-semibold text-gray-700 mb-1">代码输出目录</h3>
            <p className="text-xs text-gray-400 mb-2">生成代码后点"写入文件"，自动创建到此目录下</p>
            <input
              type="text"
              value={outputDir}
              onChange={(e) => onOutputDirChange(e.target.value)}
              placeholder="如 /Users/你的用户名/IdeaProjects/myapp"
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent placeholder:text-gray-400"
            />
          </section>

          {/* ── 其他要求 ── */}
          <section>
            <h3 className="text-sm font-semibold text-gray-700 mb-3">其他要求</h3>
            <input
              type="text"
              value={stack.extraRequirements}
              onChange={(e) => update('extraRequirements', e.target.value)}
              placeholder="如 使用 Redis 缓存、统一返回格式 ApiResponse<T>"
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent placeholder:text-gray-400"
            />
          </section>
        </div>

        <div className="px-6 pb-5 flex justify-end">
          <button onClick={onClose} className="px-6 py-2 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium rounded-lg transition-colors">
            保存
          </button>
        </div>
      </div>
    </div>
  )
}
