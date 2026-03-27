module.exports = {
    apps: [
        {
            name: "aidiagme-web",
            script: "pnpm",
            args: "start",
            instances: 1,
            autorestart: true,
            watch: false,
            max_memory_restart: "1G",
            env: {
                NODE_ENV: "production",
                PORT: 3000,
            },
            kill_timeout: 5000,
            shutdown_with_message: true,
            wait_ready: true,
            listen_timeout: 10000,
        },
        {
            name: "aidiagme-email-worker",
            script: "pnpm",
            args: "worker:email",
            instances: 1,
            autorestart: true,
            watch: false,
            max_memory_restart: "512M",
            env: {
                NODE_ENV: "production"
            },
            kill_timeout: 5000,
            shutdown_with_message: true,
        }
    ]
};
