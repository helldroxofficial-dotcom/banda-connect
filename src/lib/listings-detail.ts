import type { Listing } from "@/lib/local-data";

export type RichListingDetail = {
  id: string;
  kind: "room" | "tutor";
  imageKey: string;
  galleryKeys: string[];
  badge: { en: string; hi: string };
  highlights: { label: { en: string; hi: string }; value: { en: string; hi: string } }[];
  amenities: { en: string; hi: string }[];
  description: { en: string; hi: string };
  schedule: { en: string; hi: string };
  phoneLabel: string;
  verifiedSince: string;
  landmark: { en: string; hi: string };
  reviews: { name: string; rating: number; text: { en: string; hi: string } }[];
};

const roomDetails: Record<string, RichListingDetail> = {
  r1: {
    id: "r1",
    kind: "room",
    imageKey: "shop-general",
    galleryKeys: ["shop-general", "banner-local-shops", "runner"],
    badge: { en: "Zero Brokerage", hi: "बिना ब्रोकरेज" },
    highlights: [
      { label: { en: "Monthly Rent", hi: "मासिक किराया" }, value: { en: "₹4,500", hi: "₹4,500" } },
      { label: { en: "Deposit", hi: "सिक्योरिटी" }, value: { en: "1 Month", hi: "1 महीना" } },
      {
        label: { en: "Type", hi: "प्रकार" },
        value: { en: "1 BHK Furnished", hi: "1 BHK फर्निश्ड" },
      },
      {
        label: { en: "Preferred", hi: "पसंद" },
        value: { en: "Students / Bachelors", hi: "छात्र / बैचलर" },
      },
    ],
    amenities: [
      { en: "24×7 Water Supply", hi: "24×7 पानी सुविधा" },
      { en: "Bed, Fan & Study Table", hi: "बेड, पंखा व स्टडी टेबल" },
      { en: "Attached Washroom", hi: "अटैच्ड बाथरूम" },
      { en: "Bike Parking", hi: "बाइक पार्किंग" },
      { en: "Separate Meter", hi: "अलग बिजली मीटर" },
      { en: "8 AM Milk Delivery Zone", hi: "8 AM दूध डिलीवरी ज़ोन" },
    ],
    description: {
      en: "Clean, sunlit 1 BHK furnished room located walking distance from Degree College and main market. Quiet study-friendly lane with verified owner living downstairs and zero brokerage fee.",
      hi: "डिग्री कॉलेज और मेन मार्केट से पैदल दूरी पर साफ-सुथरा, हवादार 1 BHK फर्निश्ड कमरा। पढ़ाई के लिए शांत माहौल, नीचे मालिक रहते हैं और कोई ब्रोकरेज नहीं।",
    },
    schedule: { en: "Visit hours: 9 AM – 7 PM daily", hi: "विज़िट समय: रोज़ सुबह 9 – शाम 7" },
    phoneLabel: "+91 98••• ••241",
    verifiedSince: "2024",
    landmark: { en: "300m from Degree College Gate", hi: "डिग्री कॉलेज गेट से 300 मी." },
    reviews: [
      {
        name: "Ankit Verma",
        rating: 4.8,
        text: {
          en: "Owner is cooperative, electricity meter is separate and morning milk arrives right on time.",
          hi: "मालिक बहुत अच्छे हैं, बिजली मीटर अलग है और सुबह दूध सही समय पर मिल जाता है।",
        },
      },
      {
        name: "Deepak Yadav",
        rating: 4.5,
        text: {
          en: "Safe locality for students preparing for exams. Clean washroom and good ventilation.",
          hi: "पढ़ने वाले छात्रों के लिए सुरक्षित जगह। साफ बाथरूम और अच्छी हवा।",
        },
      },
    ],
  },
  r2: {
    id: "r2",
    kind: "room",
    imageKey: "banner-local-shops",
    galleryKeys: ["banner-local-shops", "shop-general", "banner-market-fresh"],
    badge: { en: "Family Friendly", hi: "फैमिली के लिए" },
    highlights: [
      { label: { en: "Monthly Rent", hi: "मासिक किराया" }, value: { en: "₹8,000", hi: "₹8,000" } },
      { label: { en: "Deposit", hi: "सिक्योरिटी" }, value: { en: "2 Months", hi: "2 महीने" } },
      { label: { en: "Type", hi: "प्रकार" }, value: { en: "2 BHK Flat", hi: "2 BHK फ्लैट" } },
      { label: { en: "Preferred", hi: "पसंद" }, value: { en: "Family Only", hi: "केवल परिवार" } },
    ],
    amenities: [
      { en: "Modular Kitchen", hi: "मॉड्यूलर किचन" },
      { en: "Balcony & Terrace Access", hi: "बालकनी और छत" },
      { en: "Inverter Backup", hi: "इन्वर्टर बैकअप" },
      { en: "Car / Scooter Parking", hi: "कार / स्कूटर पार्किंग" },
      { en: "Gated Society Lane", hi: "गेट वाली सुरक्षित गली" },
      { en: "Nearby School & Park", hi: "स्कूल व पार्क पास में" },
    ],
    description: {
      en: "Spacious semi-furnished 2 BHK floor in prime Civil Lines with airy rooms, wide balcony, and calm residential neighborhood. Ideal for families looking for long-term stay in Banda.",
      hi: "सिविल लाइंस के प्राइम इलाके में खुला, सेमी-फर्निश्ड 2 BHK फ्लैट। बड़ी बालकनी और शांत पारिवारिक माहौल, लंबे समय के लिए बिल्कुल उपयुक्त।",
    },
    schedule: { en: "Visit hours: 10 AM – 6 PM", hi: "विज़िट समय: सुबह 10 – शाम 6" },
    phoneLabel: "+91 94••• ••618",
    verifiedSince: "2023",
    landmark: {
      en: "Near Collectorate Circle, Civil Lines",
      hi: "कलेक्ट्रेट चौराहे के पास, सिविल लाइंस",
    },
    reviews: [
      {
        name: "Sandeep Mishra",
        rating: 4.9,
        text: {
          en: "Prime Civil Lines location, great sunlight and safe parking for family.",
          hi: "सिविल लाइंस की बेहतरीन लोकेशन, अच्छी धूप और सुरक्षित पार्किंग।",
        },
      },
    ],
  },
  r3: {
    id: "r3",
    kind: "room",
    imageKey: "runner",
    galleryKeys: ["runner", "shop-general", "shop-books"],
    badge: { en: "Room Wanted", hi: "कमरा चाहिए" },
    highlights: [
      { label: { en: "Budget", hi: "बजट" }, value: { en: "Under ₹2,500", hi: "₹2,500 तक" } },
      { label: { en: "Area", hi: "इलाका" }, value: { en: "Degree College", hi: "डिग्री कॉलेज" } },
      { label: { en: "Move-in", hi: "शिफ्टिंग" }, value: { en: "Immediate", hi: "तुरंत" } },
      { label: { en: "Type", hi: "प्रकार" }, value: { en: "Single Room", hi: "सिंगल रूम" } },
    ],
    amenities: [
      { en: "Quiet Study Space", hi: "शांत पढ़ाई का माहौल" },
      { en: "Near Bus / Auto Stand", hi: "ऑटो स्टैंड पास में" },
      { en: "Water Facility Required", hi: "पानी की सुविधा ज़रूरी" },
    ],
    description: {
      en: "Student looking for a clean single room within ₹2,500/month near Degree College. Ready to move in immediately — owners with available rooms can send direct callback request.",
      hi: "डिग्री कॉलेज के पास ₹2,500/माह तक एक साफ सिंगल रूम की ज़रूरत है। तुरंत शिफ्ट होने के लिए तैयार — कमरे वाले मालिक सीधे संपर्क कर सकते हैं।",
    },
    schedule: { en: "Available for calls: 8 AM – 9 PM", hi: "कॉल समय: सुबह 8 – रात 9" },
    phoneLabel: "+91 79••• ••809",
    verifiedSince: "2026",
    landmark: { en: "Degree College / Station Road belt", hi: "डिग्री कॉलेज / स्टेशन रोड" },
    reviews: [],
  },
};

const tutorDetails: Record<string, RichListingDetail> = {
  t1: {
    id: "t1",
    kind: "tutor",
    imageKey: "shop-books",
    galleryKeys: ["shop-books", "morning-milk-bottle", "doctor-1"],
    badge: { en: "Free Demo Class", hi: "फ्री डेमो क्लास" },
    highlights: [
      { label: { en: "Monthly Fee", hi: "मासिक फीस" }, value: { en: "₹1,200", hi: "₹1,200" } },
      { label: { en: "Classes", hi: "कक्षा" }, value: { en: "6th to 10th", hi: "कक्षा 6 से 10" } },
      {
        label: { en: "Boards", hi: "बोर्ड" },
        value: { en: "CBSE / UP Board", hi: "CBSE / UP बोर्ड" },
      },
      { label: { en: "Mode", hi: "मोड" }, value: { en: "Home Visit", hi: "होम विज़िट" } },
    ],
    amenities: [
      { en: "Mathematics & Science", hi: "गणित और विज्ञान" },
      { en: "Weekly Revision Tests", hi: "साप्ताहिक रिवीज़न टेस्ट" },
      { en: "Board Exam Notes", hi: "बोर्ड परीक्षा नोट्स" },
      { en: "Parent Progress Updates", hi: "अभिभावक प्रोग्रेस रिपोर्ट" },
      { en: "1-on-1 Doubt Solving", hi: "1-on-1 डाउट क्लियरिंग" },
      { en: "Flexible Evening Slot", hi: "शाम का समय उपलब्ध" },
    ],
    description: {
      en: "Experienced B.Sc./M.Sc. tutor with 7+ years teaching CBSE & UP Board Maths and Science in Banda. Focus on concept clarity, daily homework discipline, and high board scores.",
      hi: "बांदा में 7+ वर्षों के अनुभव वाले B.Sc./M.Sc. टीचर। CBSE व UP बोर्ड गणित और विज्ञान में कॉन्सेप्ट की मजबूत तैयारी और बोर्ड परीक्षा में बेहतर परिणाम।",
    },
    schedule: { en: "Batches: 4 PM – 8 PM (Mon–Sat)", hi: "बैच: शाम 4 – 8 बजे (सोम–शनि)" },
    phoneLabel: "+91 96••• ••114",
    verifiedSince: "2022",
    landmark: { en: "Station Road & Civil Lines (Home visit)", hi: "स्टेशन रोड व सिविल लाइंस" },
    reviews: [
      {
        name: "Ritu Sharma",
        rating: 5.0,
        text: {
          en: "My son improved from 68% to 91% in Class 10 Maths. Very punctual and patient teacher.",
          hi: "मेरे बेटे के 10वीं गणित में 68% से 91% आए। बहुत समयनिष्ठ और अच्छे टीचर।",
        },
      },
      {
        name: "Vivek Tiwari",
        rating: 4.8,
        text: {
          en: "Regular tests and handwritten notes helped my daughter gain confidence in Science.",
          hi: "नियमित टेस्ट और नोट्स से बेटी का विज्ञान में आत्मविश्वास बढ़ा।",
        },
      },
    ],
  },
  t2: {
    id: "t2",
    kind: "tutor",
    imageKey: "shop-books",
    galleryKeys: ["shop-books", "morning-salad-box", "banner-local-shops"],
    badge: { en: "Top Rated Batch", hi: "टॉप रेटेड बैच" },
    highlights: [
      { label: { en: "Monthly Fee", hi: "मासिक फीस" }, value: { en: "₹1,800", hi: "₹1,800" } },
      {
        label: { en: "Exams", hi: "परीक्षाएं" },
        value: { en: "SSC CGL / Bank", hi: "SSC CGL / बैंक" },
      },
      { label: { en: "Batch Size", hi: "बैच साइज़" }, value: { en: "Max 15", hi: "अधिकतम 15" } },
      { label: { en: "Mode", hi: "मोड" }, value: { en: "Small Batch", hi: "छोटा बैच" } },
    ],
    amenities: [
      { en: "Reasoning & Shortcuts", hi: "रीज़निंग शॉर्टकट्स" },
      { en: "Quantitative Aptitude", hi: "मैथ्स / क्वांट" },
      { en: "English Grammar & Vocab", hi: "इंग्लिश ग्रामर व वोकैब" },
      { en: "Daily Mock Practice", hi: "रोज़ाना मॉक प्रैक्टिस" },
      { en: "Printed PDF Sheets", hi: "प्रिंटेड प्रैक्टिस शीट" },
      { en: "Weekend Speed Test", hi: "वीकेंड स्पीड टेस्ट" },
    ],
    description: {
      en: "Focused competitive exam mentorship for SSC CGL, CHSL, Railway, and Bank PO/Clerk aspirants. Small batch size ensures every student gets personal attention and shortcut drills.",
      hi: "SSC CGL, CHSL, रेलवे और बैंक परीक्षाओं की फोकस्ड तैयारी। छोटे बैच से हर छात्र पर व्यक्तिगत ध्यान और स्पीड ट्रिक्स का अभ्यास।",
    },
    schedule: { en: "Morning 7–9 AM · Evening 5–7 PM", hi: "सुबह 7–9 बजे · शाम 5–7 बजे" },
    phoneLabel: "+91 88••• ••392",
    verifiedSince: "2023",
    landmark: { en: "Near Gandhi Chowk, Civil Lines", hi: "गांधी चौक के पास, सिविल लाइंस" },
    reviews: [
      {
        name: "Prashant Singh",
        rating: 4.9,
        text: {
          en: "Priya Ma'am's reasoning tricks saved so much time in my SSC tier-1 exam.",
          hi: "प्रिया मैम की रीज़निंग ट्रिक्स ने मेरे SSC पेपर में बहुत समय बचाया।",
        },
      },
    ],
  },
  t3: {
    id: "t3",
    kind: "tutor",
    imageKey: "shop-books",
    galleryKeys: ["shop-books", "runner", "morning-fruit-bowl"],
    badge: { en: "Tutor Wanted", hi: "टीचर चाहिए" },
    highlights: [
      { label: { en: "Budget", hi: "बजट" }, value: { en: "₹1,000 / mo", hi: "₹1,000 / माह" } },
      {
        label: { en: "Subject", hi: "विषय" },
        value: { en: "Spoken English", hi: "स्पोकन इंग्लिश" },
      },
      { label: { en: "Slot", hi: "समय" }, value: { en: "Evening", hi: "शाम का समय" } },
      { label: { en: "Mode", hi: "मोड" }, value: { en: "Home Visit", hi: "होम विज़िट" } },
    ],
    amenities: [
      { en: "Daily Speaking Practice", hi: "रोज़ाना बोलने का अभ्यास" },
      { en: "Interview Confidence", hi: "इंटरव्यू आत्मविश्वास" },
      { en: "Basic Grammar Help", hi: "बेसिक ग्रामर गाइड" },
    ],
    description: {
      en: "Looking for a friendly Spoken English tutor for evening home sessions in Babu Pura. Ideal for building fluent conversation skills and interview confidence.",
      hi: "बाबू पुरा में शाम को घर आकर स्पोकन इंग्लिश सिखाने वाले टीचर की ज़रूरत है। इंटरव्यू और फ्लुएंट बातचीत की प्रैक्टिस के लिए।",
    },
    schedule: { en: "Preferred time: 5 PM – 7 PM", hi: "पसंदीदा समय: शाम 5 – 7 बजे" },
    phoneLabel: "+91 70••• ••520",
    verifiedSince: "2026",
    landmark: { en: "Babu Pura main road, Banda", hi: "बाबू पुरा मेन रोड, बांदा" },
    reviews: [],
  },
};

export function getRichListingDetail(listing: Listing, kind: "room" | "tutor"): RichListingDetail {
  const source = kind === "room" ? roomDetails : tutorDetails;
  if (source[listing.id]) return source[listing.id]!;
  return {
    id: listing.id,
    kind,
    imageKey: kind === "room" ? "shop-general" : "shop-books",
    galleryKeys: [kind === "room" ? "shop-general" : "shop-books"],
    badge: { en: "Verified", hi: "सत्यापित" },
    highlights: [
      { label: { en: "Price", hi: "कीमत" }, value: { en: listing.price, hi: listing.price } },
      {
        label: { en: "Distance", hi: "दूरी" },
        value: { en: `${listing.distanceKm} km`, hi: `${listing.distanceKm} km` },
      },
    ],
    amenities: [{ en: listing.meta, hi: listing.meta }],
    description: { en: listing.meta, hi: listing.meta },
    schedule: { en: "Contact for timings", hi: "समय के लिए संपर्क करें" },
    phoneLabel: "+91 98••• ••000",
    verifiedSince: "2026",
    landmark: { en: listing.location, hi: listing.location },
    reviews: [],
  };
}
