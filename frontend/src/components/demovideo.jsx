import './home-sections.css'

export default function DemoVideo() {
  return (
    <section className="home-section" aria-labelledby="demo-title">
      <h2 id="demo-title">See how SilentSpeech AI works</h2>
      <p className="home-section-intro">
        Create a room, share the ID, then sign or speak. Each side reads what the other says.
      </p>

      <video className="demo-video" src="/videos/final_conversation.mp4" controls playsInline preload="metadata" aria-label="SilentSpeech AI demo" />
    </section>
  )
}
