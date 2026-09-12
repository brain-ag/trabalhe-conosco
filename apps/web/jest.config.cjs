module.exports = {
  displayName: 'web',
  moduleFileExtensions: ['js', 'json', 'ts', 'tsx'],
  rootDir: '.',
  setupFilesAfterEnv: ['<rootDir>/src/test/setup.ts'],
  testEnvironment: 'jsdom',
  testRegex: '.*\\.(test|spec)\\.tsx?$',
  transform: {
    '^.+\\.(t|j)sx?$': ['ts-jest', { tsconfig: 'tsconfig.json' }]
  },
  moduleNameMapper: {
    '^recharts$': '<rootDir>/src/test/recharts-mock.tsx',
    '\\.(css|less|sass|scss)$': '<rootDir>/src/test/file-mock.ts',
    '\\.(png|jpe?g|jfif|gif|svg|webp)$': '<rootDir>/src/test/file-mock.ts'
  }
};
