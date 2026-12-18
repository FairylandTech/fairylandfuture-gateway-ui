// @ts-check
import js from '@eslint/js';
import boundaries from 'eslint-plugin-boundaries';
import i18next from 'eslint-plugin-i18next';
import importX from 'eslint-plugin-import-x';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * 分层:app → pages → features → shared,只能自上而下依赖。相当于 gateway 仓库的 ArchitectureTest。
 * - shared 只能引用 shared
 * - 业务模块之间只能引用对方的 index.ts
 * - 模块内部:components 可以用 api 和 model;api 可以用 model;model 只依赖 shared/lib
 */
const SAME_FEATURE = { featureName: '{{ from.element.captured.featureName }}' };
const OTHER_FEATURE = { featureName: '!{{ from.element.captured.featureName }}' };

const architecture = {
  files: ['src/**/*.{ts,tsx}'],
  plugins: { boundaries },
  settings: {
    'import/resolver': { typescript: { alwaysTryTypes: true, project: './tsconfig.app.json' } },
    'boundaries/elements': [
      { type: 'app', pattern: 'src/app', partialMatch: false },
      { type: 'page', pattern: 'src/pages', partialMatch: false },
      { type: 'feature', pattern: 'src/features/*', partialMatch: false, capture: ['featureName'] },
      { type: 'shared', pattern: 'src/shared/*', partialMatch: false, capture: ['area'] },
      // 测试的公共代码:只给测试用,可以引用任何一层
      { type: 'test-support', pattern: 'src/test', partialMatch: false },
    ],
    'boundaries/files': [{ pattern: 'src/**/*.test.{ts,tsx}', category: 'test' }],
  },
  rules: {
    'boundaries/dependencies': [
      'error',
      {
        default: 'disallow',
        checkInternals: true,
        message:
          '违反分层约定:{{ from.element.types.[0] }} 不能引用 {{ to.element.types.[0] }} 的这个文件。见 AGENTS.md 的“目录结构和分层”',
        policies: [
          // app:可以用 pages、shared,以及业务模块的 index.ts
          {
            from: { element: { type: 'app' } },
            allow: { to: { element: { types: ['app', 'page', 'shared'] } } },
          },
          {
            from: { element: { type: 'app' } },
            allow: { to: { element: { type: 'feature', fileInternalPath: 'index.ts' } } },
          },
          // pages:可以用 shared,以及业务模块的 index.ts
          {
            from: { element: { type: 'page' } },
            allow: { to: { element: { types: ['page', 'shared'] } } },
          },
          {
            from: { element: { type: 'page' } },
            allow: { to: { element: { type: 'feature', fileInternalPath: 'index.ts' } } },
          },
          // 业务模块之间只能引用对方的 index.ts
          {
            from: { element: { type: 'feature' } },
            allow: {
              to: {
                element: { type: 'feature', fileInternalPath: 'index.ts', captured: OTHER_FEATURE },
              },
            },
          },
          {
            from: { element: { type: 'feature' } },
            allow: { to: { element: { type: 'shared' } } },
          },
          // 模块内部
          {
            from: { element: { type: 'feature', fileInternalPath: 'index.ts' } },
            allow: { to: { element: { type: 'feature', captured: SAME_FEATURE } } },
          },
          {
            from: { element: { type: 'feature', fileInternalPath: 'components/**' } },
            allow: {
              to: {
                element: {
                  type: 'feature',
                  fileInternalPath: ['components/**', 'api/**', 'model/**'],
                  captured: SAME_FEATURE,
                },
              },
            },
          },
          {
            from: { element: { type: 'feature', fileInternalPath: 'api/**' } },
            allow: {
              to: {
                element: {
                  type: 'feature',
                  fileInternalPath: ['api/**', 'model/**'],
                  captured: SAME_FEATURE,
                },
              },
            },
          },
          {
            from: { element: { type: 'feature', fileInternalPath: 'model/**' } },
            allow: {
              to: {
                element: { type: 'feature', fileInternalPath: 'model/**', captured: SAME_FEATURE },
              },
            },
          },
          // model 只依赖 shared/lib,不依赖 React 和其他 shared
          {
            from: { element: { type: 'feature', fileInternalPath: 'model/**' } },
            disallow: { to: { element: { type: 'shared', captured: { area: '!lib' } } } },
          },
          {
            from: { element: { type: 'feature', fileInternalPath: 'locales/**' } },
            allow: {
              to: {
                element: {
                  type: 'feature',
                  fileInternalPath: 'locales/**',
                  captured: SAME_FEATURE,
                },
              },
            },
          },
          // shared 只能引用 shared
          { from: { element: { type: 'shared' } }, allow: { to: { element: { type: 'shared' } } } },
          // 测试可以引用被测的任何文件
          {
            from: { file: { categories: 'test' } },
            allow: {
              to: { element: { types: ['app', 'page', 'feature', 'shared', 'test-support'] } },
            },
          },
          {
            from: { element: { type: 'test-support' } },
            allow: {
              to: { element: { types: ['app', 'page', 'feature', 'shared', 'test-support'] } },
            },
          },
          {
            to: { element: { type: 'test-support' } },
            disallow: { from: { file: { categories: '!test' } } },
          },
          // 组件和页面不直接调用请求封装,只通过本模块 api 里的 hooks
          {
            from: { element: { types: ['app', 'page'] } },
            disallow: {
              to: {
                element: {
                  type: 'shared',
                  fileInternalPath: 'http-client.ts',
                  captured: { area: 'api' },
                },
              },
            },
            message: '请求只能在业务模块的 api 层发出。',
          },
          {
            from: {
              element: {
                type: 'feature',
                fileInternalPath: ['components/**', 'model/**', 'index.ts'],
              },
            },
            disallow: {
              to: {
                element: {
                  type: 'shared',
                  fileInternalPath: 'http-client.ts',
                  captured: { area: 'api' },
                },
              },
            },
            message: '组件不直接调用请求封装,只通过本模块 api 里的 hooks。',
          },
          // OpenAPI 生成的类型只在 api 层使用,向上提供 model 里定义的类型
          {
            from: { element: { types: ['app', 'page'] } },
            disallow: {
              to: {
                element: {
                  type: 'shared',
                  fileInternalPath: ['api-schemas.ts', 'generated/**'],
                  captured: { area: 'api' },
                },
              },
            },
            message: 'OpenAPI 生成的类型只在业务模块的 api 层使用。',
          },
          {
            from: {
              element: {
                type: 'feature',
                fileInternalPath: ['components/**', 'model/**', 'index.ts'],
              },
            },
            disallow: {
              to: {
                element: {
                  type: 'shared',
                  fileInternalPath: ['api-schemas.ts', 'generated/**'],
                  captured: { area: 'api' },
                },
              },
            },
            message: 'OpenAPI 生成的类型只在业务模块的 api 层使用。',
          },
        ],
      },
    ],
    // 业务模块之间不能互相引用成环
    'import-x/no-cycle': ['error', { ignoreExternal: true }],
  },
};

export default tseslint.config(
  {
    ignores: [
      'dist/',
      'coverage/',
      'design/',
      'openapi/',
      'playwright-report/',
      'test-results/',
      'public/',
      'src/shared/api/generated/',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: {
          allowDefaultProject: ['eslint.config.js'],
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ['eslint.config.js'],
    ...tseslint.configs.disableTypeChecked,
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      'import-x': importX,
      i18next,
    },
    settings: {
      'import-x/resolver-next': [
        // eslint-plugin-import-x 用新的解析器接口
        (await import('eslint-import-resolver-typescript')).createTypeScriptImportResolver({
          project: './tsconfig.app.json',
        }),
      ],
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['error', { allowConstantExport: true }],
      // 只用具名导出
      'import-x/no-default-export': 'error',
      'import-x/no-duplicates': 'error',
      // 来自接口的内容一律按文本显示
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: '来自接口的内容一律按文本显示,不使用 dangerouslySetInnerHTML。',
        },
        // 图标默认带 aria-label(图标名),会被读进按钮和标签的名称,例如“plus 新建站点”
        {
          selector:
            "JSXOpeningElement[name.name=/(Outlined|Filled|TwoTone)$/]:not(:has(JSXAttribute[name.name='aria-hidden']))",
          message:
            '图标是装饰性的,加上 aria-hidden。名称由旁边的文字提供,只有图标的按钮用 aria-label。',
        },
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'console',
          property: 'log',
          message: '不要把调试输出留在代码里,也不要记录密钥。',
        },
      ],
      // 界面文案不写在组件里,全部放进语言文件
      'i18next/no-literal-string': [
        'error',
        {
          mode: 'jsx-only',
          'jsx-attributes': {
            include: [
              'title',
              'placeholder',
              'aria-label',
              'alt',
              'label',
              'tooltip',
              'okText',
              'cancelText',
            ],
          },
        },
      ],
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-deprecated': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
      '@typescript-eslint/naming-convention': [
        'error',
        { selector: 'typeLike', format: ['PascalCase'] },
        {
          selector: 'interface',
          format: ['PascalCase'],
          custom: { regex: '^I[A-Z]', match: false },
        },
        {
          selector: 'variable',
          types: ['boolean'],
          format: ['PascalCase'],
          prefix: ['is', 'has', 'can', 'should'],
          filter: { regex: '^_', match: false },
        },
      ],
    },
  },
  {
    files: ['src/**/*.tsx'],
    ...jsxA11y.flatConfigs.recommended,
  },
  architecture,
  {
    // 测试和测试的公共代码里可以写字面量
    files: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'e2e/**', 'scripts/**'],
    rules: {
      'i18next/no-literal-string': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },
  {
    // 工具的配置文件要求默认导出
    files: ['*.config.{js,ts}'],
    rules: { 'import-x/no-default-export': 'off' },
  },
  {
    files: ['e2e/**', 'scripts/**', '*.config.{js,ts}'],
    languageOptions: { globals: globals.node },
  },
  prettier,
);
