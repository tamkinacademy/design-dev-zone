// ১) Firebase থেকে পাওয়া তথ্য এখানে বসান (SETUP.txt দেখুন)
export const firebaseConfig = {
  apiKey: "AIzaSyChBYYoxgZ-PQKjArBnimzcW6QA6-crq-I",
  authDomain: "design-dev-zone.firebaseapp.com",
  projectId: "design-dev-zone",
  appId: "1:329535435691:web:b368491b2579e0bd8bd8ee",
};

// ২) যোগাযোগ (অ্যাডমিন প্যানেলের "সেটিংস" থেকেও বদলানো যায়)
export const SETTINGS = { whatsapp: "", facebook: "", email: "" };

// শুরুতে যে কাজগুলো দেখাবে। নতুন কাজ অ্যাডমিন প্যানেল থেকে যোগ করুন।
export const WORKS = [
  { image: "work-cover.jpg",   title: "ফেসবুক কভার",        type: "design" },
  { image: "work-logo.jpg",    title: "লোগো ডিজাইন",        type: "design" },
  { image: "work-welcome.jpg", title: "সোশ্যাল মিডিয়া পোস্ট", type: "design" },
];

// দাম খালি থাকলে "আলোচনা সাপেক্ষে" দেখাবে
export const PACKAGES = [
  { type: "design", name: "লোগো ডিজাইন", price: "", features: "ইউনিক কনসেপ্ট\nস্বচ্ছ PNG ফাইল\nসংশোধনের সুযোগ", order: 1 },
  { type: "design", name: "সোশ্যাল মিডিয়া পোস্ট", price: "", features: "ব্র্যান্ডের রঙে ডিজাইন\nHD ছবি\nসংশোধনের সুযোগ", order: 2 },
  { type: "design", name: "কভার ও ব্যানার", price: "", features: "ফেসবুক বা ইউটিউব কভার\nমোবাইলে মানানসই\nHD ছবি", order: 3 },
  { type: "web", name: "ল্যান্ডিং পেজ", price: "", features: "এক পেজের সাইট\nমোবাইল ফ্রেন্ডলি\nঅর্ডার বা যোগাযোগ ফর্ম", order: 4 },
  { type: "web", name: "বিজনেস ওয়েবসাইট", price: "", features: "একাধিক সেকশন\nকাজ বা পণ্যের গ্যালারি\nমোবাইল ফ্রেন্ডলি", order: 5 },
  { type: "web", name: "অ্যাডমিন প্যানেলসহ সাইট", price: "", features: "নিজেই তথ্য আপডেট\nঅর্ডার ও মেসেজ গ্রহণ\nনিরাপদ লগইন", order: 6 },
];
