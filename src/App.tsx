import Closing from './components/Closing';
import ChapterRail from './components/ChapterRail';
import Header from './components/Header';
import Hero from './components/Hero';
import Moments from './components/Moments';
import Overview from './components/Overview';
import People from './components/People';
import Rhythm from './components/Rhythm';
import Words from './components/Words';

export default function App() {
  return (
    <>
      <Header />
      <ChapterRail />
      <main>
        <Hero />
        <Overview />
        <Rhythm />
        <People />
        <Words />
        <Moments />
        <Closing />
      </main>
    </>
  );
}
