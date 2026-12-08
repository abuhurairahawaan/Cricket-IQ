import "./hero.scss";

const Hero = () => {
  return (
    <section className="hero">
      <div className="hero__overlay"></div>

      <div className="hero__content">
        <h1 className="hero__title">
          AI Powered <span>Cricket Player</span>  
          <br />
          Performance Analysis
        </h1>

        <p className="hero__subtitle">
          Predict future performance, compare players with legends,
          <br />
          and analyze cricket careers using Machine Learning.
        </p>

        <div className="hero__features">
          <div className="feature">📊 Data-Driven Predictions</div>
          <div className="feature">🤖 ML Based Player Comparison</div>
          <div className="feature">⚡ Fast & Accurate Analysis</div>
        </div>

       
      </div>
    </section>
  );
};

export default Hero;
