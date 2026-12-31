
import HeroSection from "../../components/HeroSection";

export default function Home() {
  return (
    <main>
      <HeroSection />

      <section className="section">
        <h2>Bulk Orders for Gyms, Oilfield Crews & Small Businesses</h2>

        <p style={{ opacity: 0.8 }}>
          Need 25, 50, or 100+ pieces? We specialize in
          high-quantity custom prints with clean finishes
          and consistent quality.
        </p>

        <p
          style={{
            opacity: 0.9,
            marginTop: "8px",
            fontWeight: "600",
          }}
        >
          Trusted by local gyms, oilfield companies and
          growing businesses across Midland, TX.
        </p>

        <ul className="feature-list">
          <li>Gym merchandise & promo items</li>
          <li>Oilfield crew keychains & gear tags</li>
          <li>Company giveaways & event swag</li>
          <li>School teams & fundraisers</li>
          <li>Local business branding</li>
        </ul>
      </section>

      <section className="section">
        <h2>Custom & Industrial 3D Printing</h2>

        <p style={{ opacity: 0.85 }}>
          From personalized products to functional components,
          JNC3Designs provides custom 3D printing solutions
          for individuals, businesses, and industrial operations
          throughout the Permian Basin.
        </p>

        <ul className="feature-list">
          <li>Custom functional parts & adapters</li>
          <li>Prototyping & product development</li>
          <li>Custom fixtures & protective covers</li>
          <li>Business signage & branded products</li>
          <li>Small-batch & bulk production</li>
        </ul>

        <a href="/projects" className="button-primary">
          Explore Customer Projects →
        </a>
      </section>

      <section className="section">
        <h2>Why Choose JNC3Designs?</h2>

        <ul className="feature-list">
          <li>Local Midland, TX business</li>
          <li>Bulk pricing available</li>
          <li>Fast turnaround times</li>
          <li>Custom logo & branding options</li>
          <li>High-quality, clean finishes</li>
        </ul>
      </section>

      <section className="section">
        <h2>How It Works</h2>

        <div className="steps-grid">
          <div className="step-card">
            <div className="step-num">1</div>
            <h3>Send Your Idea</h3>
            <p>
              Message us your logo, concept, or reference
              photo. We’ll confirm sizing, colors,
              and quantity.
            </p>
          </div>

          <div className="step-card">
            <div className="step-num">2</div>
            <h3>Approve Quote</h3>
            <p>
              We’ll send pricing and a quick mockup if
              needed. Bulk discounts available for
              25+ pieces.
            </p>
          </div>

          <div className="step-card">
            <div className="step-num">3</div>
            <h3>Print & Deliver</h3>
            <p>
              We print your order with clean finishes
              and consistent quality. Local pickup in
              Midland or shipping available.
            </p>
          </div>
        </div>
      </section>

      <section className="section">
        <h2>Gallery</h2>

        <div className="gallery-grid">
          <img className="gallery-img" src="/custom.jpeg" alt="Custom 3D print" />
          <img className="gallery-img" src="/custom1.jpeg" alt="Custom 3D print" />
          <img className="gallery-img" src="/custome3.jpeg" alt="Custom 3D print" />
          <img className="gallery-img" src="/custom4.jpeg" alt="Custom 3D print" />
          <img className="gallery-img" src="/keychain.jpeg" alt="Custom keychain" />
          <img className="gallery-img" src="/keychain1.jpeg" alt="Custom keychain" />
          <img className="gallery-img" src="/keychain2.jpeg" alt="Custom keychain" />
          <img className="gallery-img" src="/tumbler-topper.jpeg" alt="Tumbler topper" />
          <img className="gallery-img" src="/tumbler-topper2.jpeg" alt="Tumbler topper" />
        </div>

        <a
          href="/gallery"
          className="button-primary"
          style={{
            display: "inline-block",
            marginTop: "20px",
          }}
        >
          View Full Gallery →
        </a>
      </section>

      <section className="section" id="quote">
        <h2>Get a Custom Quote</h2>

        <p style={{ opacity: 0.85, marginBottom: "20px" }}>
          Have a project in mind? Tell us what you need
          and let’s bring your idea to life.
        </p>

        <form
          action="https://formspree.io/f/xykdwayl"
          method="POST"
        >
          <input
            type="hidden"
            name="_subject"
            value="New Website Quote Request - JNC3Designs"
          />

          <div style={{ marginBottom: "10px" }}>
            <input
              type="text"
              name="Name"
              placeholder="Your Name"
              required
              style={{ padding: "8px", width: "100%" }}
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <input
              type="email"
              name="Email"
              placeholder="Your Email"
              required
              style={{ padding: "8px", width: "100%" }}
            />
          </div>

          <div style={{ marginBottom: "10px" }}>
            <textarea
              name="Details"
              placeholder="Order details..."
              required
              style={{ padding: "8px", width: "100%" }}
            />
          </div>

          <button type="submit" className="button-primary">
            Send Request
          </button>
        </form>

        <p
          style={{
            fontSize: "12px",
            opacity: 0.6,
            marginTop: "10px",
          }}
        >
          Custom and industrial parts are customer-approved
          for intended use. By submitting a request,
          you agree to our{" "}
          <a href="/policies" className="underline">
            Shop Policies
          </a>.
        </p>
      </section>

      <section className="section">
        <h2>Recommended Tools & Materials</h2>

        <p style={{ opacity: 0.85 }}>
          Explore trusted materials and supplies from
          one of the brands we use in our own
          3D printing operations.
        </p>

        <a
          href="https://overture3d.com/?aff=145&utm_source=affiliate&utm_medium=referral&utm_campaign=affiliate"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-block",
            marginTop: "10px",
            color: "#4f7cff",
            fontWeight: "600",
            textDecoration: "underline",
          }}
        >
          Shop Overture 3D →
        </a>

        <p
          style={{
            fontSize: "12px",
            opacity: 0.6,
            marginTop: "6px",
          }}
        >
          *Some links may be affiliate links, meaning
          we may earn a small commission at no extra
          cost to you.
        </p>
      </section>

      <section className="section">
        <h2>Contact</h2>
        <p>Email: jnc3designs@gmail.com</p>
        <p>Phone: 432-894-0429</p>
        <p>
          Instagram: https://www.instagram.com/jnc3designs/
        </p>
      </section>

      <section
        className="section"
        style={{
          borderTop: "1px solid rgba(255,255,255,0.1)",
          marginTop: "40px",
        }}
      >
        <div
          style={{
            textAlign: "center",
            opacity: 0.7,
            fontSize: "14px",
          }}
        >
          <p style={{ marginBottom: "10px" }}>
            © {new Date().getFullYear()} JNC3Designs LLC
          </p>

          <p>
            <a href="/policies" className="underline">
              Terms & Conditions / Shop Policies
            </a>
          </p>
        </div>
      </section>
    </main>
  );
}
