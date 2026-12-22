import Navbar from "@/components/Navbar";
import WebsiteEventGallery from "@/components/WebsiteEventGallery";
import Footer from "@/components/Footer";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      {children}
      <WebsiteEventGallery />
      <Footer />
    </>
  );
}
