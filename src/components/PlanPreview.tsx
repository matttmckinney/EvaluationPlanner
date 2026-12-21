/** A static picture of the Planner for the home page: steps, a design choice and the plan score. */
export function PlanPreview() {
  const steps = ["Setup", "Readiness", "Logic model", "Questions", "Design", "Sample size", "Measures", "Ethics", "Budget", "Review", "Outputs"];
  return (
    <div className="dash pp" data-tilt aria-hidden="true">
      <div className="dash-top">
        <div className="dots"><i /><i /><i /></div>
        <span className="note">Adult bridge program · DOL SCC</span>
      </div>
      <div className="pp-grid">
        <ol className="pp-steps">
          {steps.map((s, i) => (
            <li key={s} className={i < 4 ? "done" : i === 4 ? "now" : ""}><em>{i < 4 ? "✓" : i + 1}</em>{s}</li>
          ))}
        </ol>
        <div className="pp-main">
          <p className="pp-q"><span className="tag t-outcome">outcome</span> Do completers enroll in credit courses within two terms at higher rates?</p>
          <div className="pp-opt on"><b>Outcome (pre-post, targets)</b><span>Recommended · uses records you keep</span></div>
          <div className="pp-opt"><b>Developmental</b><span>Required by DOL SCC</span></div>
          <div className="pp-opt blocked"><b>Randomized trial</b><span>No fair way to assign at random</span></div>
          <div className="pp-foot">
            <div className="pp-score"><b>92</b><span>plan quality</span></div>
            <div className="pp-budget"><b>$73,825</b><span>3.1% of budget · within the 5% cap</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
