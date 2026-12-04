import { defineConfig, devices } from '@playwright/test';

export default defineConfig({ testDir:'test/playwright', timeout:20_000, fullyParallel:false, reporter:'line', use:{ baseURL:'http://127.0.0.1:18767', trace:'retain-on-failure' }, webServer:{ command:'node scripts/admin-test-server.js', url:'http://127.0.0.1:18767/admin/', reuseExistingServer:false, timeout:10_000 }, projects:[{name:'chromium',use:{...devices['Desktop Chrome']}}] });
