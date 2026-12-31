import "./globals.css";
import Script from "next/script";

export const metadata = {
  title: "Jetking Maninagar | Admissions Open 2027–28 | Cloud, Cyber Security and IT Courses in Ahmedabad",
  description: "Admissions open for 2027–28 at Jetking Maninagar, opposite Maninagar Railway Station. BCA and MCA degrees, career programmes and short-term IT courses, all integrated with AI skills. Apply now.",
  icons: { icon: "/assets/img/favicon.png" },
  openGraph: {
    title: "Jetking Maninagar | 12th pass? Get skilled. Get placed.",
    description: "Degree, career and short-term IT programmes with hands-on labs and placement support. Admissions open for 2027–28.",
    type: "website"
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Script id="gtm-data-layer" strategy="beforeInteractive">
          {`window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());`}
        </Script>
        <Script
          src="https://www.googletagmanager.com/gtm.js?id=GTM-NS3S5GL"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
