import './home-sections.css'

// Change names, tips and file names to match the signs your model is trained on.
// Videos go in public/videos/signs/
const SIGNS = [
  { name: 'Hello', video: '/videos/signs/hello.mp4' },
  { name: 'Good morning', video: '/videos/signs/Good morning.mp4' },
  { name: 'I am fine', video: '/videos/signs/i am fine.mp4' },
]

export default function TrySigns() {
  return (
    <section className="home-section" aria-labelledby="try-signs-title">
      <h2 id="try-signs-title">Signs you can try</h2>
      <p className="home-section-intro">Watch a sign, then try it yourself in a room.</p>

      <div className="sign-grid">
        {SIGNS.map((sign) => (
          <figure className="sign-card" key={sign.video}>
            <video src={sign.video} controls muted loop playsInline preload="metadata" aria-label={`How to sign ${sign.name}`} />
            <figcaption>
              <strong>{sign.name}</strong>
              <span>{sign.tip}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}
