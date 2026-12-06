
const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
    {
        ignores: [
            'node_modules/**',
            'coverage/**',
            'data/**'
        ]
    },
    js.configs.recommended,
    {
        files: ['src/**/*.js', 'tests/**/*.js'],

        languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'commonjs',

            globals: {
                ...globals.node
            }
        },

        rules: {
            'no-unused-vars': [
                'error',
                { argsIgnorePattern: '^_' }
            ],
            'no-console': 'off',
            'eqeqeq': 'error',
            'no-var': 'error',
            'prefer-const': 'error'
        }
    },
    {
        files: ['tests/**/*.js'],

        languageOptions: {
            globals: {
                ...globals.jest
            }
        }
    }
];
