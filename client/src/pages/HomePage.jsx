import { Link } from 'react-router-dom';

export function HomePage() {
  return (
    <div className="home-container">
      <h1 className="home-title">Our story</h1>
      <p className="home-story-text">
        We believe in good. We launched Fresh Pan Pizza Best Excuse Awards on our
        Facebook fan page. Fans were given situations where they had to come up
        with wacky and fun excuses. The person with the best excuse won the Best
        Excuse Badge and won Pizzeria&apos;s vouchers. Their enthusiastic response
        proved that Pizzeria&apos;s Fresh Pan Pizza is the Tastiest Pan Pizza. Ever!
      </p>
      <p className="home-story-text">
        Ever since we launched the Tastiest Pan Pizza, ever, people have not been
        able to resist the softest, cheesiest, crunchiest, butteriest Fresh Pan
        Pizza. They have been leaving the stage in the middle of a performance
        and even finding excuses to be disqualified in a football match.
      </p>
      <p className="home-story-text">
        We launched Fresh Pan Pizza Best Excuse Awards on our Facebook fan page.
        Fans were given situations where they had to come up with wacky and fun
        excuses. The person with the best excuse won the Best Excuse Badge and
        won Pizzeria&apos;s vouchers. Their enthusiastic response proved that
        Pizzeria&apos;s Fresh Pan Pizza is the Tastiest Pan Pizza. Ever!
      </p>

      <section className="home-section">
        <img
          src="/images/home/ingredients.svg"
          alt="Fresh pizza ingredients and dough"
          className="home-section-img"
        />
        <div>
          <h2>Ingredients</h2>
          <p>
            We&apos;re ruthless about goodness. We have no qualms about tearing up
            a day-old lettuce leaf (straight from the farm), or steaming a baby
            (carrot). Cut. Cut. Chop. Chop. Steam. Steam. Stir. Stir. While
            they&apos;re still young and fresh - that&apos;s our motto. It makes
            the kitchen a better place.
          </p>
        </div>
      </section>

      <section className="home-section">
        <div>
          <h2>Our Chefs</h2>
          <p>
            They make sauces sing and salads dance. They create magic with skill,
            knowledge, passion, and stirring spoons (among other things). They
            make goodness so good, it doesn&apos;t know what to do with itself. We
            do though. We send it to you.
          </p>
        </div>
        <img
          src="/images/home/chefs.svg"
          alt="Pizzeria chefs in the kitchen"
          className="home-section-img"
        />
      </section>

      <section className="home-section">
        <img
          src="/images/home/delivery-timer.svg"
          alt="45 minute delivery timer"
          className="home-section-img"
        />
        <div>
          <h2>45 min delivery</h2>
          <p>
            Hot, fresh pan pizzas baked to order and delivered right to your
            doorstep within 45 minutes.
          </p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <Link to="/order" className="btn btn-amber">
              Order Pizza
            </Link>
            <Link to="/build" className="btn btn-dark">
              Build Ur Pizza
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
