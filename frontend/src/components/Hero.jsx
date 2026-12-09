import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import API from '../api';

const STEPS = [
  { n: '01', title: 'Clubs upload', text: 'Clubs add their players and upload highlight videos.' },
  { n: '02', title: 'Scouts discover', text: 'Scouts browse player profiles and watch their videos.' },
  { n: '03', title: 'Talent gets seen', text: 'Scouts shortlist players, take notes and share opinions.' },
];

// Landing section shown to visitors who are not logged in.
const Hero = ({ videoCount }) => {
  const [playerCount, setPlayerCount] = useState(null);

  useEffect(() => {
    API.get('/players')
      .then((res) => setPlayerCount(res.data.length))
      .catch(() => {});
  }, []);

  return (
    <section className="mb-16 md:mb-24">
      <div className="relative overflow-hidden border border-gray-800 rounded-xl bg-ink-2 px-6 py-14 md:px-14 md:py-20">
        {/* Pitch lines in the background */}
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]" aria-hidden="true">
          <div className="absolute left-1/2 top-0 bottom-0 border-l-2 border-white"></div>
          <div className="absolute left-1/2 top-1/2 w-64 h-64 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"></div>
          <div className="absolute right-0 top-1/2 w-40 h-72 -translate-y-1/2 border-2 border-r-0 border-white"></div>
        </div>

        <div className="relative max-w-3xl">
          <p className="text-accent text-xs md:text-sm font-bold uppercase tracking-[0.3em] mb-5">
            Football scouting platform
          </p>
          <h1 className="text-6xl md:text-8xl leading-[0.85] text-white">
            Next
            <br />
            <span className="text-accent">Generation</span>
          </h1>
          <p className="text-gray-400 text-lg md:text-xl mt-6 max-w-xl">
            Clubs showcase their young talents. Scouts discover them first. Highlights, profiles and notes in one place.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 mt-9">
            <Link
              to="/register?role=scout"
              className="bg-accent text-black px-8 py-4 rounded-sm font-extrabold uppercase tracking-wide text-center hover:bg-accent-hover transition-colors"
            >
              Join as scout
            </Link>
            <Link
              to="/register?role=club"
              className="border border-gray-600 text-white px-8 py-4 rounded-sm font-extrabold uppercase tracking-wide text-center hover:border-accent hover:text-accent transition-colors"
            >
              Join as club
            </Link>
          </div>
        </div>

        <div className="relative flex gap-10 mt-14">
          <div>
            <p className="font-display italic font-black text-5xl text-white">{playerCount ?? '–'}</p>
            <p className="text-xs uppercase tracking-widest text-gray-500 mt-1">Players</p>
          </div>
          <div>
            <p className="font-display italic font-black text-5xl text-white">{videoCount ?? '–'}</p>
            <p className="text-xs uppercase tracking-widest text-gray-500 mt-1">Videos</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
        {STEPS.map((s) => (
          <div key={s.n} className="border-l-4 border-accent bg-ink-2 px-6 py-6">
            <p className="font-display italic font-black text-accent text-2xl">{s.n}</p>
            <h3 className="font-display italic font-extrabold uppercase text-2xl text-white mt-1">{s.title}</h3>
            <p className="text-gray-400 mt-2">{s.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default Hero;
