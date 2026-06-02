import "./globals.css";

export const metadata = {
  title: "AVG Studio — AI Video Generation",
  description: "End-to-end AI-powered video generation and editing platform. Generate scripts, create animated scenes, and export professional videos.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  );
}
