import LegalPage from './LegalPage'

const SECTIONS = [
  { number: '1', title: 'What Are Cookies?', content: `Cookies are small text files placed on your device when you visit a website. They help the website work properly and provide reporting information.` },
  { number: '2', title: 'How Eyecojic Uses Cookies', content: `We use essential cookies to operate our website, analytics cookies to understand usage, and account cookies to manage your session.` },
  { number: '3', title: 'Third-Party Cookies', content: `We use Google Analytics and social media plugins which may set cookies through our site.` },
  { number: '4', title: 'Your Choices', content: `You can accept or reject cookies via our cookie consent banner or your browser settings.` },
  { number: '5', title: 'More Information', content: `Visit AllAboutCookies.org for comprehensive information about cookies and how to manage them.` },
  { number: '6', title: 'Changes to This Policy', content: `We may update this Cookies Policy from time to time. Please re-visit regularly to stay informed.` },
  { number: '7', title: 'Contact Us', content: `Email: info@eyecojic.com\n\nEyecojic, R'Keon Life Sciences, Noida, Uttar Pradesh, India.` },
]

export default function CookiePolicyPage() {
  return (
    <LegalPage
      title={<>Cookie <em className="italic text-bronze">Policy.</em></>}
      subtitle="This policy explains how Eyecojic uses cookies and similar tracking technologies on our website."
      sections={SECTIONS}
    />
  )
}
