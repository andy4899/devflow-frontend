'use client'

import { TechStack } from '@/lib/types'

interface Props {
  stack: TechStack
  onChange: (stack: TechStack) => void
  onClose: () => void
}

const FIELD_CONFIG: { key: keyof TechStack; label: string; placeholder: string; options?: string[] }[] = [
  { key: 'backendLang', label: '后端语言', placeholder: '如 Java', options: ['Java', 'Python', 'Go', 'Node.js', 'PHP'] },
  { key: 'backendFramework', label: '后端框架', placeholder: '如 Spring Boot', options: ['Spring Boot', 'Django', 'FastAPI', 'Gin', 'Express', 'Laravel'] },
  { key: 'jdkVersion', label: 'JDK 版本', placeholder: '如 17', options: ['8', '11', '17', '21'] },
  { key: 'springbootVersion', label: 'Spring Boot 版本', placeholder: '如 2.7.18', options: ['2.7.18', '3.2.0', '3.3.0'] },
  { key: 'buildTool', label: '构建工具', placeholder: '如 Maven', options: ['Maven', 'Gradle'] },
  { key: 'database', label: '数据库', placeholder: '如 MySQL', options: ['MySQL', 'PostgreSQL', 'Oracle', 'SQLite', 'MongoDB'] },
  { key: 'orm', label: 'ORM', placeholder: '如 MyBatis', options: ['MyBatis', 'MyBatis-Plus', 'JPA/Hibernate', 'GORM', 'Prisma'] },
  { key: 'frontendLang', label: '前端语言', placeholder: '如 TypeScript', options: ['TypeScript', 'JavaScript'] },
  { key: 'frontendFramework', label: '前端框架', placeholder: '如 React + Next.js', options: ['React + Next.js', 'Vue 3', 'React', 'Angular', 'Nuxt.js'] },
  { key: 'extraRequirements', label: '其他要求', placeholder: '如 使用 Redis 缓存、统一返回格式 ApiResponse<T>' },
]

export default function TechStackModal({ stack, onChange, onClose }: Props) {
  const update = (key: keyof TechStack, value: string) =>
    onChange({ ...stack, [key]: value })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <div>
            <h2 className="text-lg font-bold text-gray-900">技术栈设置</h2>
            <p className="text-xs text-gray-500 mt-0.5">设置一次，所有步骤自动使用</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="p-6 grid grid-cols-2 gap-4">
          {FIELD_CONFIG.map(({ key, label, placeholder, options }) => (
            <div key={key} className={key === 'extraRequirements' ? 'col-span-2' : ''}>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>
              {options ? (
                <div className="relative">
                  <select
                    value={stack[key]}
                    onChange={(e) => update(key, e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent appearance-none pr-8"
                  >
                    <option value="">不指定</option>
                    {options.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs">▼</span>
                </div>
              ) : (
                <input
                  type="text"
                  value={stack[key]}
                  onChange={(e) => update(key, e.target.value)}
                  placeholder={placeholder}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent placeholder:text-gray-400"
                />
              )}
            </div>
          ))}
        </div>

        <div className="px-6 pb-5 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            保存
          </button>
        </div>
      </div>
    </div>
  )
}
