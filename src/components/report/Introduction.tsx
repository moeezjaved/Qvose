// Qoves-style intro / disclaimer screen — the first thing in the report.
export function Introduction() {
  return (
    <div className="q-section">
      <h1 className="q-display">
        Every <em>Glow-Up</em> Starts By <em>Understanding</em> One's Face
      </h1>
      <p className="q-lead">
        We're excited to guide you through your aesthetic assessment, designed to give you insight
        into your facial characteristics. This process combines facial-landmark analysis with
        aesthetic science to highlight opportunities to enhance your appearance — without surgery,
        and while preserving what makes you, you.
      </p>

      <h3 className="q-h3">What to Expect</h3>
      <ol className="q-expect">
        <li>
          <strong>Comprehensive Insights</strong>
          <span>Understand each of your facial features and how they shape your overall appearance.</span>
        </li>
        <li>
          <strong>Visualisation</strong>
          <span>See small visualisations of your face with subtle changes, so you can judge the impact for yourself.</span>
        </li>
        <li>
          <strong>As Personalised As It Gets</strong>
          <span>Every assessment factors in your age, gender, and goals for the most relevant insights.</span>
        </li>
      </ol>

      <h3 className="q-h3">Data Usage</h3>
      <p className="q-fine">
        Your photos are analysed on your own device for the geometry and on-device model tests —
        they are not uploaded for those. The optional skin scan is the only step that sends an image
        to a cloud provider, and only when you choose to run it. Results are for your personal use.
      </p>
      <p className="q-fine">
        FaceLab is for entertainment and self-improvement only and is not medical advice. Let's begin.
      </p>
    </div>
  );
}
