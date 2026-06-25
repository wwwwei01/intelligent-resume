/** @type {import('next').NextConfig} */
const nextConfig = {
    serverExternalPackages: ['better-sqlite3'],
    images: {
        domains: [],
    },
};

module.exports = nextConfig;
