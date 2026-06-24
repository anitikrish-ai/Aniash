/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { Link } from "react-router-dom";
import { 
  Cloud, Check, RefreshCw, FileText, Server, AlertTriangle, 
  Database, HelpCircle, HardDriveUpload, Code, ArrowLeft, ArrowUpRight
} from "lucide-react";
import { signInWithGoogleAndDrive, getGoogleAccessToken } from "../firebase";

export default function HostingGuide() {
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const handleSaveToDrive = async () => {
    setIsSaving(true);
    setSaveStatus("idle");
    setErrorMessage("");

    try {
      let token = getGoogleAccessToken();
      
      // If token is missing, trigger popup Google Sign-In with Drive Scope
      if (!token) {
        const result = await signInWithGoogleAndDrive();
        token = result?.accessToken || null;
      }

      if (!token) {
        throw new Error("Could not acquire Google Drive authorization.");
      }

      const docTitle = "Animelok - Web Hosting and Deployment Guide";
      const guideHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>${docTitle}</title>
          <style>
            body { font-family: 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 800px; margin: 40px auto; padding: 20px; }
            h1 { color: #1e40af; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; font-size: 2.2em; font-weight: bold; margin-bottom: 20px; }
            h2 { color: #0f766e; margin-top: 35px; border-bottom: 1px solid #f1f5f9; padding-bottom: 6px; font-size: 1.6em; }
            h3 { color: #0284c7; margin-top: 25px; font-size: 1.25em; }
            p { margin-bottom: 16px; }
            code { background: #f1f5f9; padding: 3px 6px; border-radius: 4px; font-family: 'Courier New', Courier, monospace; font-size: 0.9em; color: #0f172a; }
            pre { background: #f8fafc; border: 1px solid #e2e8f0; padding: 14px; border-radius: 8px; overflow-x: auto; font-family: 'Courier New', Courier, monospace; font-size: 0.85em; margin: 16px 0; }
            ul, ol { margin-bottom: 24px; padding-left: 20px; }
            li { margin-bottom: 8px; }
            .note { background: #f0fdf4; border-left: 4px solid #22c55e; padding: 14px; border-radius: 4px; margin: 24px 0; color: #166534; }
            .warning { background: #fffbeb; border-left: 4px solid #f59e0b; padding: 14px; border-radius: 4px; margin: 24px 0; color: #78350f; }
            table { border-collapse: collapse; width: 100%; border: 1px solid #cbd5e1; margin: 24px 0; }
            th { background-color: #f1f5f9; border: 1px solid #cbd5e1; padding: 10px; text-align: left; font-weight: bold; }
            td { border: 1px solid #cbd5e1; padding: 10px; }
            .footer-info { margin-top: 50px; font-size: 0.8em; color: #64748b; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 15px; }
          </style>
        </head>
        <body>
          <h1>Animelok Full-Stack Hosting &amp; Deployment Guide</h1>
          <p>This document explains exactly how to deploy and host the <strong>Animelok</strong> full-stack application (Vite React frontend + Express Node.js backend + Firebase Firestore database).</p>
          
          <h2>Core Application Architecture</h2>
          <ul>
            <li><strong>Frontend:</strong> Single Page Application (SPA) built using React, Vite, and Tailwind CSS.</li>
            <li><strong>Backend:</strong> Express.js server in Node.js (<code>server.ts</code>), handling API requests, caching Jikan API responses, and rate-limiting to prevent rate-limit blocks (429).</li>
            <li><strong>Database:</strong> Firebase Firestore for syncing watch histories across client instances.</li>
          </ul>

          <h2>1. Hosting on Railway (Recommended &amp; Easiest)</h2>
          <p>Railway is a full-stack container cloud platform. It runs Node.js natively and builds the front-end static files automatically during deployment, keeping the server active to process Jikan API calls seamlessly.</p>
          
          <h3>What to Upload:</h3>
          <p>Deploy the <strong>entire project repository</strong> (all source files except <code>node_modules/</code> and build directories, managed automatically by <code>.gitignore</code>).</p>

          <h3>Detailed Deployment Steps:</h3>
          <ol>
            <li><strong>GitHub Sync:</strong> Push your complete workspace repository to a GitHub account (either public or private).</li>
            <li><strong>Railway Setup:</strong> Sign in at <a href="https://railway.app" target="_blank">Railway.app</a>, click <strong>"New Project"</strong>, and choose <strong>"Deploy from GitHub repo"</strong>. Select your Animelok repository.</li>
            <li><strong>Environment Setup:</strong> Under the <strong>"Variables"</strong> tab of your service, click <strong>"Add Variable"</strong> and define:
              <ul>
                <li><code>PORT = 3000</code></li>
                <li><code>GEMINI_API_KEY = (your gemini API key)</code></li>
                <li><code>NODE_ENV = production</code></li>
              </ul>
            </li>
            <li><strong>Build Commands:</strong> Railway reads your <code>package.json</code> automatically:
              <ul>
                <li><strong>Build Script:</strong> <code>npm run build</code> (compiles Vite frontend assets and bundles <code>server.ts</code> via esbuild into <code>dist/server.cjs</code>).</li>
                <li><strong>Start Script:</strong> <code>npm run start</code> (boots up <code>dist/server.cjs</code>).</li>
              </ul>
            </li>
            <li><strong>Domain Generation:</strong> In Railway under <strong>"Settings"</strong> -> <strong>"Networking"</strong>, click <strong>"Generate Domain"</strong> to get a public SSL URL like <code>https://your-app.up.railway.app/app/</code>.</li>
          </ol>

          <div class="note">
            <strong>Pro-Tip:</strong> Hosting the full-stack bundle on Railway ensures that rate limiting, search, scheduling, and watch history sync functions work instantly out of the box with zero modifications to the API endpoints.
          </div>

          <h2>2. Hosting on InfinityFree (Static Frontend Only)</h2>
          <p>InfinityFree is a free web hosting platform. It uses Apache servers and only supports static assets (HTML/CSS/JS) and PHP scripts. <strong>It does not support Node.js processes.</strong></p>
          <p>Because Animelok relies on an Express API backend, hosting it solely on InfinityFree will cause all live features (search, watch streams, trending lists) to fail, unless you connect the static build to a remote Node.js backend.</p>

          <h3>What to Upload to InfinityFree:</h3>
          <p>Only the compiled frontend files inside your local <strong><code>dist/</code></strong> folder after running <code>npm run build</code>.</p>

          <h3>Deployment Steps:</h3>
          <ol>
            <li><strong>Run Build locally:</strong> Open your terminal and run <code>npm run build</code>. This generates a <code>dist/</code> directory.</li>
            <li><strong>Create .htaccess File:</strong> To prevent 404 errors during client-side route refreshes, create a file named <code>.htaccess</code> inside your local <code>dist/</code> directory with the following content:
              <pre>
RewriteEngine On
RewriteCond %{DOCUMENT_ROOT}%{REQUEST_URI} -f [OR]
RewriteCond %{DOCUMENT_ROOT}%{REQUEST_URI} -d
RewriteRule ^ - [L]
RewriteRule ^ index.html [L]
              </pre>
            </li>
            <li><strong>Upload Assets:</strong> Connect to your InfinityFree account via FTP (using FileZilla) or the online File Manager. Go to the <strong><code>htdocs/</code></strong> folder and upload the entire contents of your local <code>dist/</code> folder.</li>
          </ol>

          <div class="warning">
            <strong>Important Warning:</strong> Since there is no Node.js backend on InfinityFree, you must host your backend server on another platform (like Railway), and edit your React code to fetch from your absolute backend URL (e.g., changing <code>fetch("/api/...")</code> to <code>fetch("https://your-railway-app.up.railway.app/api/...")</code>) before building and uploading.
          </div>

          <h2>Summary Table: Which Files to Upload Where</h2>
          <table border="1" cellpadding="8" style="border-collapse: collapse; width: 100%; border-color: #cbd5e1; font-size: 0.9em; text-align: left;">
            <thead>
              <tr style="background-color: #f1f5f9;">
                <th>Platform</th>
                <th>Files to Upload</th>
                <th>Destination Folder</th>
                <th>Supports Backend?</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Railway</strong></td>
                <td>Entire project repository (managed via Git)</td>
                <td>Repository root (automatic deployment)</td>
                <td><strong>Yes</strong> (Full Node.js server support)</td>
              </tr>
              <tr>
                <td><strong>InfinityFree</strong></td>
                <td>Only compiled assets in <code>dist/</code> folder (+ <code>.htaccess</code>)</td>
                <td><code>htdocs/</code> folder</td>
                <td><strong>No</strong> (Static HTML/JS only)</td>
              </tr>
            </tbody>
          </table>

          <p class="footer-info">Generated automatically by Animelok Google Drive Workspace Integration on ${new Date().toLocaleDateString()}</p>
        </body>
        </html>
      `;

      // Google Drive API Multipart Upload
      const metadata = {
        name: "Animelok_Hosting_Deployment_Guide",
        mimeType: "application/vnd.google-apps.document", // Automatically converts HTML to an editable Google Doc!
      };

      const boundary = "animelok_drive_upload_boundary_xyz";
      const delimiter = `\r\n--${boundary}\r\n`;
      const close_delimiter = `\r\n--${boundary}--`;

      const body = 
        delimiter +
        'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
        JSON.stringify(metadata) +
        delimiter +
        'Content-Type: text/html; charset=UTF-8\r\n\r\n' +
        guideHtml +
        close_delimiter;

      const driveRes = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": `multipart/related; boundary=${boundary}`,
        },
        body: body
      });

      if (!driveRes.ok) {
        const errText = await driveRes.text();
        throw new Error(`Google Drive API responded with status ${driveRes.status}: ${errText}`);
      }

      setSaveStatus("success");
    } catch (err: any) {
      console.error(err);
      setSaveStatus("error");
      setErrorMessage(err.message || "Failed to upload document to Google Drive.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="pt-24 pb-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/5 pb-6">
        <div className="space-y-1">
          <Link to="/account" className="inline-flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 transition-colors mb-2">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Account</span>
          </Link>
          <h1 className="font-display font-bold text-2xl md:text-3xl text-white tracking-tight flex items-center gap-2.5">
            <Cloud className="w-8 h-8 text-blue-400 animate-pulse" />
            <span>Hosting & Deployment Guide</span>
          </h1>
          <p className="text-xs text-gray-400 font-mono">
            Step-by-step instructions for hosting on InfinityFree & Railway
          </p>
        </div>

        {/* Save to Drive Box */}
        <div className="glass-card p-4 rounded-2xl flex flex-col sm:flex-row items-center gap-4 border border-blue-500/10">
          <div className="space-y-0.5 text-center sm:text-left">
            <h4 className="font-semibold text-xs text-white flex items-center justify-center sm:justify-start gap-1.5">
              <FileText className="w-3.5 h-3.5 text-blue-400" />
              <span>Google Drive Integration</span>
            </h4>
            <p className="text-[10px] text-gray-500 font-mono">
              Save guide as Google Doc with one click
            </p>
          </div>
          
          <button
            onClick={handleSaveToDrive}
            disabled={isSaving}
            className="w-full sm:w-auto px-4 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-600/50 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-500/20 cursor-pointer shrink-0"
          >
            {isSaving ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : saveStatus === "success" ? (
              <>
                <Check className="w-3.5 h-3.5 text-green-300" />
                <span>Saved to Drive!</span>
              </>
            ) : (
              <>
                <HardDriveUpload className="w-3.5 h-3.5" />
                <span>Save to Google Drive</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Save Status Notification Banner */}
      {saveStatus === "success" && (
        <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-2xl flex items-start gap-3.5">
          <div className="p-1.5 bg-green-500/20 rounded-lg text-green-400 shrink-0">
            <Check className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <h4 className="font-semibold text-xs text-green-400">Successfully Uploaded &amp; Converted!</h4>
            <p className="text-[11px] text-gray-300 leading-relaxed font-mono">
              Your copy has been securely uploaded to Google Drive as a native Google Doc named <strong>"Animelok_Hosting_Deployment_Guide"</strong>. You can now access, edit, and download it as PDF/DOCX from your personal Google Drive account!
            </p>
          </div>
        </div>
      )}

      {saveStatus === "error" && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-start gap-3.5">
          <div className="p-1.5 bg-red-500/20 rounded-lg text-red-400 shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <h4 className="font-semibold text-xs text-red-400">Google Drive Upload Failed</h4>
            <p className="text-[11px] text-gray-300 leading-relaxed font-mono">
              {errorMessage}
            </p>
          </div>
        </div>
      )}

      {/* Grid Guide Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left main content columns */}
        <div className="lg:col-span-8 space-y-8">
          
          {/* Quick summary */}
          <div className="p-5 bg-white/[0.01] border border-white/5 rounded-3xl space-y-3">
            <h3 className="font-display font-bold text-sm text-white uppercase tracking-wider flex items-center gap-2">
              <Database className="w-4 h-4 text-blue-400" />
              <span>Full-Stack App Overview</span>
            </h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Animelok consists of a **Vite React frontend SPA** and an **Express.js backend server** that proxies and caches public API calls to prevent 429 ratelimits. It also uses **Firebase Firestore** to securely sync watch histories.
            </p>
          </div>

          {/* Platform 1: Railway */}
          <div className="glass-card p-6 rounded-3xl border border-white/5 space-y-4 relative overflow-hidden group">
            <div className="absolute top-1/2 left-0 -translate-y-1/2 w-32 h-32 bg-emerald-500/5 rounded-full blur-[60px] pointer-events-none" />
            
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-500/10 rounded-xl text-emerald-400 shrink-0">
                  <Server className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-sm text-white tracking-tight uppercase">
                    1. Hosting on Railway (Recommended)
                  </h2>
                  <p className="text-[10px] text-emerald-400 font-mono">Supports entire full-stack app natively</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Recommended
              </span>
            </div>

            <p className="text-xs text-gray-300 leading-relaxed">
              Railway is container-based hosting, allowing the Express API backend to remain alive 24/7 to cache resources and sync Firebase states cleanly.
            </p>

            <div className="space-y-3 pt-2">
              <h4 className="font-semibold text-xs text-white">Files to Deploy:</h4>
              <p className="text-xs text-gray-400 font-mono leading-relaxed bg-black/30 p-3 rounded-xl border border-white/5">
                📁 <strong>Deploy Entire Workspace:</strong> Push all repository files (except <code>node_modules/</code>, handled via `.gitignore`) directly to a public or private GitHub repository.
              </p>
            </div>

            <div className="space-y-3">
              <h4 className="font-semibold text-xs text-white">Detailed Process:</h4>
              <ol className="list-decimal list-inside space-y-2 pl-1 text-xs text-gray-400">
                <li>Create an account at <a href="https://railway.app" target="_blank" rel="noreferrer" className="text-blue-400 hover:underline inline-flex items-center gap-0.5">Railway.app <ArrowUpRight className="w-3 h-3" /></a> and connect GitHub.</li>
                <li>Select <strong>"Deploy from GitHub repo"</strong> and pick this app's repo.</li>
                <li>Go to the <strong>Variables</strong> tab and click <strong>"Add Variable"</strong> to define:
                  <ul className="list-disc list-inside pl-4 mt-1.5 space-y-1 text-gray-500 font-mono text-[10px]">
                    <li><code>PORT = 3000</code></li>
                    <li><code>GEMINI_API_KEY = (your key)</code></li>
                    <li><code>NODE_ENV = production</code></li>
                  </ul>
                </li>
                <li>Railway reads your <code>package.json</code> build scripts automatically and spins up the environment seamlessly.</li>
                <li>In <strong>Settings</strong> -&gt; <strong>Networking</strong>, click <strong>"Generate Domain"</strong> to get your public production address.</li>
              </ol>
            </div>
          </div>

          {/* Platform 2: InfinityFree */}
          <div className="glass-card p-6 rounded-3xl border border-white/5 space-y-4 relative overflow-hidden group">
            <div className="absolute top-1/2 left-0 -translate-y-1/2 w-32 h-32 bg-amber-500/5 rounded-full blur-[60px] pointer-events-none" />

            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-500/10 rounded-xl text-amber-400 shrink-0">
                  <Cloud className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-sm text-white tracking-tight uppercase">
                    2. Hosting on InfinityFree
                  </h2>
                  <p className="text-[10px] text-amber-400 font-mono">Static HTML/JS hosting only (No Node.js)</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-amber-500/10 text-amber-400 border border-amber-500/20">
                Static Only
              </span>
            </div>

            <p className="text-xs text-gray-300 leading-relaxed">
              InfinityFree is a free static web server. It **cannot** run Node.js/Express, so the search proxies and rate limits won't run natively on InfinityFree unless connected to a separate backend.
            </p>

            <div className="space-y-3 pt-2">
              <h4 className="font-semibold text-xs text-white">Files to Upload:</h4>
              <div className="text-xs text-gray-400 font-mono leading-relaxed bg-black/30 p-4 rounded-xl border border-white/5 space-y-1.5">
                <p className="text-white font-bold">📂 Only the output folder assets:</p>
                <p>Run <code>npm run build</code> locally to compile the client-side SPA. Upload all files from inside your local <code>dist/</code> folder into InfinityFree's <code>htdocs/</code> folder via FileZilla FTP or the online file explorer.</p>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-semibold text-xs text-white">Required Routing Helper (.htaccess):</h4>
              <p className="text-[10px] text-gray-400 leading-relaxed">
                Since React handles page routing internally, you must place an Apache rewrite file inside InfinityFree's <code>htdocs/</code> directory so page refreshes don't return 404 errors:
              </p>
              <pre className="text-[10px] font-mono bg-black/50 p-3 rounded-xl border border-white/5 text-gray-300">
{`RewriteEngine On
RewriteCond %{DOCUMENT_ROOT}%{REQUEST_URI} -f [OR]
RewriteCond %{DOCUMENT_ROOT}%{REQUEST_URI} -d
RewriteRule ^ - [L]
RewriteRule ^ index.html [L]`}
              </pre>
            </div>

            <div className="p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-xl flex gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <p className="text-[10px] text-amber-300 leading-relaxed font-mono">
                <strong>Attention:</strong> To prevent breaking search and streams on InfinityFree, host the server on Railway first, and modify frontend endpoint fetches in React from relative paths to your Railway production API endpoint before building.
              </p>
            </div>
          </div>

        </div>

        {/* Right sidebar column */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* File structure comparison */}
          <div className="glass-card p-5 rounded-3xl border border-white/5 space-y-4">
            <h4 className="font-semibold text-xs text-white uppercase tracking-wider flex items-center gap-2">
              <Code className="w-4 h-4 text-blue-400" />
              <span>Where do files go?</span>
            </h4>
            
            <div className="space-y-4 font-mono text-[10px] text-gray-400">
              <div className="space-y-1.5">
                <span className="text-emerald-400 font-bold block">🟩 FOR RAILWAY (Deploy Entire):</span>
                <p className="bg-white/[0.02] p-2.5 rounded-lg border border-white/5 leading-relaxed">
                  /server.ts <br />
                  /package.json <br />
                  /src/ <br />
                  /firebase-applet-config.json <br />
                  /vite.config.ts
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="text-amber-400 font-bold block">🟨 FOR INFINITYFREE (Static dist/):</span>
                <p className="bg-white/[0.02] p-2.5 rounded-lg border border-white/5 leading-relaxed">
                  /htdocs/index.html <br />
                  /htdocs/assets/ <br />
                  /htdocs/.htaccess
                </p>
              </div>
            </div>
          </div>

          {/* Quick FAQ info */}
          <div className="glass-card p-5 rounded-3xl border border-white/5 space-y-3.5">
            <h4 className="font-semibold text-xs text-white flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-blue-400" />
              <span>FAQ &amp; Advice</span>
            </h4>

            <div className="space-y-3 text-[11px] text-gray-400 leading-relaxed">
              <div className="space-y-0.5">
                <h5 className="font-bold text-white">Can I host database on InfinityFree?</h5>
                <p>No, but Firestore operates independently from your host. It will sync securely from any live client location!</p>
              </div>

              <div className="space-y-0.5">
                <h5 className="font-bold text-white">Why does Jikan throw rate limit errors?</h5>
                <p>The backend proxy in <code>server.ts</code> includes queuing and rate limiting to prevent this. This is why hosting on Railway is the perfect choice.</p>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
