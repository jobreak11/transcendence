import React from 'react'
import './global.css'
import './style.css'
import LanguageProvider from './components/language/LanguageProvider'

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className='max-w-screen overflow-x-hidden'>
        <LanguageProvider>
          {children}
          </LanguageProvider>
      </body>
    </html>
  );
}