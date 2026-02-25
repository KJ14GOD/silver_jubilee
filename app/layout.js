import "./globals.css";

export const metadata = {
  title: "Silver Jubilee Terminal",
  description: "Interactive anniversary terminal experience",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
