import { defineConfig } from '@playwright/test'
import { resolve } from 'node:path'

const baseURL = 'http://127.0.0.1:5268'

export default defineConfig({
  testDir: './tests',
  use: { baseURL, channel: 'msedge' },
  webServer: {
    command: `dotnet run --no-build --urls ${baseURL}`,
    cwd: '../server',
    env: {
      ASPNETCORE_ENVIRONMENT: 'Development',
      ConnectionStrings__Posterrr: `Data Source=${resolve('../server/obj', `test-${Date.now()}.db`)}`,
      Logging__LogLevel__Default: 'Warning'
    },
    url: `${baseURL}/api/posts`
  }
})
