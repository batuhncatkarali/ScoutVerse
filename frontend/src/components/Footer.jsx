import React from 'react';
import { Logo } from './Header';

// Add your profile URLs here. Links left empty are not shown.
const SOCIAL_LINKS = [
  { name: 'Instagram', href: '' },
  { name: 'Twitter', href: '' },
  { name: 'LinkedIn', href: '' },
];

const Footer = () => {
  const socials = SOCIAL_LINKS.filter((s) => s.href);

  return (
    <footer className="bg-black text-gray-400 py-10 border-t border-gray-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center text-center md:text-left">
          
          {}
          <div>
            <Logo className="text-3xl text-white" />
            <p className="mt-2 text-sm">Discover the stars of the future today.</p>
          </div>

          {}
          <div>
            <h3 className="text-accent font-bold mb-3 uppercase tracking-widest text-xs">Contact</h3>
            <ul className="text-sm space-y-2">
              <li>📍 Lefke, Kuzey Kıbrıs</li>
              <li>📧 catkaralibatuhan@gmail.com</li>
              <li>📞 +90 (507) 625 36 00</li>
            </ul>
          </div>

          {socials.length > 0 && (
            <div>
              <h3 className="text-accent font-bold mb-3 uppercase tracking-widest text-xs">Follow</h3>
              <div className="flex justify-center md:justify-start space-x-6">
                {socials.map((s) => (
                  <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                    {s.name}
                  </a>
                ))}
              </div>
            </div>
          )}

        </div>

        <div className="border-t border-gray-900 mt-8 pt-4 text-center text-xs">
          <p>&copy; {new Date().getFullYear()} ScoutVerse. All rights reserved. | Developed by Yaşar Batuhan Çatkaralı.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;