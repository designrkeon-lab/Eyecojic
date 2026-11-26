import LegalPage from './LegalPage'

const SECTIONS = [
  { number: '1', title: 'Information We Collect', content: `We collect information you provide directly when you use our website, create an account, place an order, subscribe to our newsletter, or contact us.\n\n- Name, email address, phone number, and postal address.\n- Payment information (processed securely; we do not store full card numbers).\n- Order history and preferences.\n- Communications you send us.` },
  { number: '2', title: 'How We Use Your Information', content: `We use the information we collect to:\n\n- Process and fulfil your orders.\n- Create and manage your account.\n- Respond to customer service requests.\n- Send promotional communications where you have consented.\n- Analyse website usage and improve our services.\n- Comply with legal and regulatory obligations.` },
  { number: '3', title: 'Protection of Your Information', content: `We implement appropriate technical and organisational security measures including SSL encryption, restricted access, and PCI-DSS compliant payment processing.` },
  { number: '4', title: 'Sharing Your Information', content: `We do not sell your personal information. We share with trusted service providers (shipping, payment, email) who are contractually obligated to keep it confidential.` },
  { number: '5', title: 'Third-party Services', content: `Our website may link to third-party sites including Amazon, Flipkart, and Myntra. We are not responsible for their privacy practices.` },
  { number: '6', title: 'Cookies', content: `We use cookies to enhance your browsing experience and analyse site traffic. You can control cookie settings through your browser.` },
  { number: '7', title: "Children's Privacy", content: `Our website is not directed to children under 13. If you believe a child has provided us information, contact us at info@eyecojic.com.` },
  { number: '8', title: 'Your Rights', content: `You may request access, correction, deletion, or portability of your personal data. Contact us at info@eyecojic.com.` },
  { number: '9', title: 'Changes to This Policy', content: `We may update this policy at any time. We will notify you of material changes via email or website notice.` },
  { number: '10', title: 'Contact Us', content: `Email: info@eyecojic.com\n\nEyecojic, R'Keon Life Sciences, Noida, Uttar Pradesh, India.` },
]

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      title={<>Privacy <em className="italic text-bronze">Policy.</em></>}
      subtitle="Your privacy matters to us. This policy explains how Eyecojic collects, uses, and protects your personal information."
      sections={SECTIONS}
    />
  )
}
