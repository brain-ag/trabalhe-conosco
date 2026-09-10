module.exports = {
  displayName: 'api-http',
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testEnvironment: 'node',
  testRegex: 'test/.*\\.api\\.int-spec\\.ts$',
  testTimeout: 60000,
  maxWorkers: 1,
  transform: {
    '^.+\\.(t|j)s$': [
      '@swc/jest',
      {
        jsc: {
          parser: {
            syntax: 'typescript',
            decorators: true
          },
          transform: {
            legacyDecorator: true,
            decoratorMetadata: true
          },
          target: 'es2023'
        },
        module: {
          type: 'commonjs'
        }
      }
    ]
  },
  transformIgnorePatterns: ['/node_modules/(?!@nestjs/)']
};
