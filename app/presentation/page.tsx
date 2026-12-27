export default function PresentationPage() {
    return (
      <main className="fixed inset-0 z-50 bg-black">
        <iframe
          src="/presentation.html"
          title="Qalamoon Compass Presentation"
          className="h-full w-full border-0"
          allowFullScreen
        />
      </main>
    );
  }