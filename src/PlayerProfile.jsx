import {useState} from 'react';
export function PlayerProfile(){
  const [bio,setBio]=useState(false);
  return (
    <div className="playerHUD" data-bio={bio}>
      <h2>Player Profile: <strong>Raed</strong></h2>
      <div className="playerIdentity">
        <img src="/editorial/raed-player.webp" alt="Cyberpunk character portrait of Raed Alnen"/>
        <dl><dt>Spawn point:</dt><dd>Dubai, UAE</dd><dt>Studied:</dt><dd>Software Engineering at Ittihad Private University</dd><dt>Status:</dt><dd className="playerStatus">Available for work</dd></dl>
      </div>
      <p className="playerBio">Hey, I’m Raed. I’ve always been interested in technology, and I’ve found my favorite corner of it in web development. I specialize in web design with 3D experiences, but I’m happy working across the web—from shaping an interface to bringing its features to life.</p>
      <button className="profileSwitch" aria-expanded={bio} onClick={()=>setBio(!bio)}>{bio?'← Player details':'Read bio →'}</button>
    </div>
  );
}
