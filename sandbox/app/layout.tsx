import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Flagsmith Safe Release — WeMakeDevs Hackathon Demo',
  description:
    'Live demo of the flagsmith-safe-release Agent Skill: Safe Feature Rollout ' +
    '& Incident Kill-Switch with zero redeploy.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-black-beauty font-sans antialiased">{children}</body>
    </html>
  )
}
