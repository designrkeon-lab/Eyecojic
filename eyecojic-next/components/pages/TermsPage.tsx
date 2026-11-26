import LegalPage from './LegalPage'

const SECTIONS = [
  { number: '1', title: 'Use of This Website', content: `By accessing and using the Eyecojic website, you accept and agree to be bound by these Terms & Conditions and our Privacy Policy.` },
  { number: '2', title: 'Ordering and Payments', content: `All orders are subject to acceptance and availability. Prices are in Indian Rupees (INR) inclusive of applicable GST.` },
  { number: '3', title: 'Shipping and Delivery', content: `We aim to dispatch all orders within 2 to 3 business days. Estimated delivery is 5 to 7 business days within India.` },
  { number: '4', title: 'Returns and Refunds', content: `Products may be returned within 7 days of delivery if unused, unopened, and in original packaging with proof of purchase.` },
  { number: '5', title: 'Intellectual Property', content: `All content on this website is the property of Eyecojic / R'Keon Life Sciences and protected by applicable intellectual property laws.` },
  { number: '6', title: 'Product Descriptions', content: `Eyecojic products are cosmetic skin-care products and are not intended to diagnose, treat, cure, or prevent any disease.` },
  { number: '7', title: 'Limitation of Liability', content: `To the fullest extent permitted by law, Eyecojic shall not be liable for any indirect, incidental, or consequential damages.` },
  { number: '8', title: 'Governing Law', content: `These Terms are governed by the laws of India. Disputes shall be subject to the jurisdiction of courts in Noida, Uttar Pradesh, India.` },
  { number: '9', title: 'Contact Us', content: `Email: info@eyecojic.com\n\nEyecojic, R'Keon Life Sciences, Noida, Uttar Pradesh, India.` },
]

export default function TermsPage() {
  return (
    <LegalPage
      title={<>Terms &amp; <em className="italic text-bronze">Conditions.</em></>}
      subtitle="Please read these Terms & Conditions carefully before using our website or purchasing our products."
      sections={SECTIONS}
    />
  )
}
