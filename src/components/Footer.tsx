/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Link } from "react-router-dom";
import { Github, MessageSquare, Instagram, Shield, HelpCircle, Mail, ExternalLink } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-white/5 bg-[#020205] text-gray-400 mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          
          {/* Brand Info */}
          <div className="md:col-span-2 space-y-4">
            <Link to="/home" className="flex items-center gap-2 group">
              <div class-name="branding-logo" className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center font-display font-extrabold text-white text-base">
                A
              </div>
              <span className="font-display font-bold text-lg tracking-tight text-white group-hover:text-blue-400 transition-colors">
                Animelok
              </span>
            </Link>
            <p className="text-xs leading-relaxed max-w-sm text-gray-400">
              Your cinematic, lightning-fast sanctuary for premium anime streaming. Sync your schedules, curate your collection, and dive into spectacular narratives instantly.
            </p>
            {/* Social Icons */}
            <div className="flex items-center gap-4 pt-2">
              <a
                href="https://www.instagram.com/sasuke.csx?igsh=a3JiZDdyd2s2cTc4"
                target="_blank"
                rel="noreferrer referrer"
                className="w-8 h-8 rounded-lg bg-white/5 border border-white/5 flex items-center justify-center hover:bg-white/10 hover:text-white transition-all text-gray-400"
                title="Instagram"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href="https://discord.com"
                target="_blank"
                rel="noreferrer referrer"
                className="w-8 h-8 rounded-lg bg-white/5 border border-white/5 flex items-center justify-center hover:bg-white/10 hover:text-white transition-all text-gray-400"
                title="Discord"
              >
                <MessageSquare className="w-4 h-4" />
              </a>
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer referrer"
                className="w-8 h-8 rounded-lg bg-white/5 border border-white/5 flex items-center justify-center hover:bg-white/10 hover:text-white transition-all text-gray-400"
                title="GitHub"
              >
                <Github className="w-4 h-4" />
              </a>
              <a
                href="mailto:support@animelok.com"
                className="w-8 h-8 rounded-lg bg-white/5 border border-white/5 flex items-center justify-center hover:bg-white/10 hover:text-white transition-all text-gray-400"
                title="Contact Email"
              >
                <Mail className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4 text-xs">
            <h4 className="font-display font-semibold text-white uppercase tracking-wider text-sm">Categories</h4>
            <ul className="space-y-2.5">
              <li><Link to="/home" className="hover:text-blue-400 transition-colors">Home</Link></li>
              <li><Link to="/trending" className="hover:text-blue-400 transition-colors">Trending</Link></li>
              <li><Link to="/latest" className="hover:text-blue-400 transition-colors">Latest Episodes</Link></li>
              <li><Link to="/schedules" className="hover:text-blue-400 transition-colors">Schedules</Link></li>
              <li><Link to="/random" className="hover:text-blue-400 transition-colors">Random Surprise</Link></li>
            </ul>
          </div>

          {/* Legal / Policies */}
          <div className="space-y-4 text-xs">
            <h4 className="font-display font-semibold text-white uppercase tracking-wider text-sm">Legal & Content</h4>
            <ul className="space-y-2.5">
              <li><Link to="/account" className="hover:text-blue-400 transition-colors flex items-center gap-1.5"><Shield className="w-3.5 h-3.5" /> DMCA Policy</Link></li>
              <li><Link to="/account" className="hover:text-blue-400 transition-colors flex items-center gap-1.5"><HelpCircle className="w-3.5 h-3.5" /> Privacy Policy</Link></li>
              <li><Link to="/account" className="hover:text-blue-400 transition-colors">Terms of Service</Link></li>
              <li><Link to="/account" className="hover:text-blue-400 transition-colors">Disclaimer</Link></li>
            </ul>
          </div>

        </div>

        {/* Legal Disclaimer block */}
        <div className="border-t border-white/5 my-10 pt-8 text-center md:text-left space-y-4">
          <p className="text-xs text-gray-500 leading-relaxed font-mono">
            <strong>Legal Disclaimer:</strong> Animelok does not host any videos on its servers. All videos are embedded from publicly available third-party sources. We do not store any media files. All streaming content remains the properties of their respective owners. Please address any copyright complaints directly to the host files or embedded server providers.
          </p>
        </div>

        {/* Copyright and Bottom Area */}
        <div className="border-t border-white/5 pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-gray-500">
          <span>© 2026 Animelok. All rights reserved.</span>
          <div className="flex items-center gap-2 font-mono text-[10px]">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
            <span>All systems functional</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
