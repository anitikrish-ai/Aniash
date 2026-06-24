# 🎬 ANIASH - Premium Anime Streaming Platform

ANIASH is a high-performance, full-stack React and TypeScript anime streaming platform designed for enthusiasts. It features real-time schedules, advanced catalog filtering, favorites lists with local persistence, and guest list progress tracking, all wrapped in a premium cinematic user interface.

This repository is optimized for **local development**, containerized deployment via **Docker**, and cloud deployment on **Railway** and **InfinityFree**.

---

## 🚀 Deployment Capabilities & Routing Options

To maintain 100% platform compatibility without breaking code structures, we have added native deployment support for multiple architectures:

| Platform | Type | Redirection Handler | Routing Level | Perfect For |
| :--- | :--- | :--- | :--- | :--- |
| **Local Development** | Full-stack (TSX/Vite) | Express (`server.ts`) | Server-side SPA Fallback | Iterative Development |
| **Railway** | Container / Node.js | Express (`dist/server.cjs`) | Production Node Proxy | scalable Cloud Hosting |
| **InfinityFree** | Apache Shared Hosting | `.htaccess` | Client-side Rewrite Rules | Budget Shared Hosting |
| **Jamstack** (Netlify/CF) | Static Hosting | `_redirects` | Dynamic Edge Redirects | Static Edge Networks |
| **Windows IIS / Azure** | Enterprise Hosting | `web.config` | XML URL Rewrite Module | Windows Server IIS |

---

## 🛠️ Local Development Setup

To run ANIASH locally:

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Configure Environment Variables**:
   Copy `.env.example` to `.env` and fill in your keys:
   ```bash
   cp .env.example .env
   ```

3. **Start Development Server**:
   ```bash
   npm run dev
   ```
   The application will boot up at `http://localhost:3000`.

---

## 🐳 Containerized Deployment (Docker & Compose)

ANIASH is fully containerized using a high-performance, multi-stage **Dockerfile** that builds the production assets and runs the optimized Express server on Alpine Node.

### Run with Docker Compose
To build and run the app locally inside a container:
```bash
docker-compose up --build
```
The app will be accessible at `http://localhost:3000`.

### Build Raw Docker Image
```bash
docker build -t aniash:latest .
docker run -p 3000:3000 --env-file .env aniash:latest
```

---

## 🚂 Railway Deployment Guide

Railway reads the `railway.json` and uses the production `Dockerfile` to compile and deploy the full-stack Express platform automatically.

### Easy Git Deployment
1. Create a new project in your **Railway Dashboard**.
2. Select **Deploy from GitHub repository** and select your ANIASH repo.
3. Railway will automatically detect the `Dockerfile` / `railway.json` configuration.
4. Go to **Variables** on Railway and add:
   - `GEMINI_API_KEY` (Your Gemini Developer API key)
   - `APP_URL` (Your Railway service public URL once generated)
5. Under settings, configure your Domain (Railway will generate a secure `*.up.railway.app` HTTPS domain).
6. Save and deploy!

---

## ♾️ InfinityFree (Apache Shared Hosting) Deployment

Since InfinityFree only supports hosting static files or PHP, we compile the React application into standalone static assets that run completely in the browser while maintaining perfect SPA routing.

### Step-by-Step InfinityFree Deployment
1. **Compile Production Assets**:
   ```bash
   npm run build
   ```
   This will output compile folders inside `dist/`. The post-build script will automatically inject `.htaccess`, `web.config`, and `_redirects` into the `dist/` directory.

2. **Connect via FTP**:
   Use an FTP client like **FileZilla** to connect to your InfinityFree account.

3. **Upload Files**:
   - Open the `htdocs/` folder on your FTP server.
   - Drag and drop the **entire contents of your local `dist/` folder** directly into the `htdocs/` folder.
   - Verify that `.htaccess` is uploaded successfully to the root of `htdocs/`.

4. **Enjoy Perfect Routing**:
   The Apache `.htaccess` file automatically redirects nested route refreshes (like `/app/home`, `/app/watch/...`, and `/app/trending`) straight to `app/index.html` without throwing a 404 error, ensuring React Router runs flawlessly on shared hosting.

---

## 📂 Configuration Files Summary

The following deployment assets are configured in the repository root:

*   **`Dockerfile`**: Compiles TSX components, builds static assets, packages the backend, and serves them.
*   **`docker-compose.yml`**: Simplifies local image building and environment injection.
*   **`nginx.conf`**: Ideal for setting up reverse-proxies on custom VPS / virtual machines.
*   **`.htaccess`**: Implements Apache `RewriteEngine` mapping for shared hosts like InfinityFree.
*   **`web.config`**: Formats path mapping rules for IIS / Azure platforms.
*   **`_redirects`**: Standard single-line fallback directives for Vercel, Netlify, and Cloudflare Pages.
*   **`railway.json`**: Optimizes the Railway cloud runner configuration.

---

## 📜 Licensing & Usage
This project is built using React, Vite, Tailwind CSS, and Express. Backed by Jikan/MyAnimeList open APIs.
All stream routes utilize external guest integrations.
