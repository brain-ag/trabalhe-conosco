module.exports = {
  displayName: 'api-persistence',
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testEnvironment: 'node',
  testRegex: 'test/.*\\.persistence\\.int-spec\\.ts$',
  testTimeout: 60000,
  maxWorkers: 1,
  transformIgnorePatterns: ['/node_modules/(?!@nestjs/)'],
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
  }
};
