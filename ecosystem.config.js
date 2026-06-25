// ==============================================================================
// Intelligent Resume - PM2 Ecosystem Configuration
// ==============================================================================
// Usage:
//   Start:    pm2 start ecosystem.config.js
//   Stop:     pm2 stop intelligent-resume
//   Restart:  pm2 restart intelligent-resume
//   Logs:     pm2 logs intelligent-resume
//   Monitor:  pm2 monit
//   Save:     pm2 save
//   Startup:  pm2 startup (auto-start on system boot)
// ==============================================================================

module.exports = {
  apps: [
    {
      name: "intelligent-resume",
      script: "node_modules/.bin/next",
      args: "start",
      cwd: __dirname,
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "512M",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
      },
      env_production: {
        NODE_ENV: "production",
        PORT: 3000,
      },
      // Logging
      log_date_format: "YYYY-MM-DD HH:mm:ss Z",
      error_file: "./logs/error.log",
      out_file: "./logs/out.log",
      merge_logs: true,
      // Graceful shutdown
      kill_timeout: 5000,
      listen_timeout: 10000,
      // Health check
      health_check_grace_period: 10000,
    },
  ],
};
