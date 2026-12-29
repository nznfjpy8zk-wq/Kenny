// Kenny de kangoeroe. Stemming: streng, boos, juicht, rust of rent. Met kop = true alleen het hoofd.
function kenny(mood = 'streng', kop = false) {
  const fur = '#cf8a5e', dark = '#a8633f', light = '#fbe2cf', ink = '#2c0a16';
  const arms = {
    streng: 'M70 122C46 126 40 146 62 154M130 122C154 126 160 146 138 154',
    juicht: 'M72 122C52 112 42 94 38 72M128 122C148 112 158 94 162 72',
    rust: 'M71 122C56 132 52 146 57 160M129 122C144 132 148 146 143 160',
    rent: 'M72 122C52 126 46 136 54 146M128 122C146 118 154 110 156 98',
  };
  arms.boos = arms.streng;
  if (kop) arms.juicht = arms.rust; // geen halve armen naast het hoofd
  const happy = mood === 'juicht', calm = mood === 'rust', hop = mood === 'rent';
  const eyes = `<g fill="${ink}"><ellipse cx="83" cy="76" rx="6" ry="7.5"/><ellipse cx="117" cy="76" rx="6" ry="7.5"/></g><g fill="#fff"><circle cx="85" cy="73" r="2.2"/><circle cx="119" cy="73" r="2.2"/></g>`;
  const b = mood === 'boos' ? 4 : 0, brows = calm || happy ? '' : `<path d="M71 ${64 - b}L92 ${69 + b / 2}M129 ${64 - b}L108 ${69 + b / 2}" stroke="${ink}" stroke-width="5.5" stroke-linecap="round"/>`;
  const mouth = happy ? '<path d="M89 100q11 3 22 0q-2 13 -11 13t-11 -13z" fill="#7a1e2c"/>' : `<path d="${calm ? 'M91 101q9 7 18 0' : mood === 'boos' ? 'M91 106q9 -8 18 0' : hop ? 'M91 101q9 6 18 0' : 'M91 103h18'}" fill="none" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/>`;
  const shoe = (x, y, flip, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${flip} 1)"><path d="M-14 -13h17c3 8 17 8 23 17v4h-40z" fill="#fff"/><path d="M-14 7h40v6h-40z" fill="#e0476f"/><path d="M4 -8l6 6M-2 -8l5 6" stroke="#e0476f" stroke-width="3"/></g>`;
  const ear = (x, r) => `<g transform="translate(${x} 36) rotate(${r})"><ellipse rx="14" ry="33" fill="${fur}"/><ellipse cy="3" rx="7" ry="23" fill="#f2a9b9"/></g>`;
  return `<svg class="kenny" viewBox="${kop ? '42 1 116 116' : '0 0 204 218'}" role="img" aria-label="Kenny de kangoeroe"><g${hop ? ' transform="rotate(9 100 120) translate(0 -8)"' : ''}>
    <path d="M118 160C146 176 164 176 ${hop ? '184 150C190 142 200 146 197 156C186 192 150 202 116 188z' : '190 190C202 194 200 206 188 206C158 208 128 204 108 188z'}" fill="${dark}"/>
    <path d="M100 100C122 100 132 118 138 142C146 172 136 194 100 194C64 194 54 172 62 142C68 118 78 100 100 100z" fill="${fur}"/>
    <path d="M100 116C115 116 122 132 124 150C126 176 118 188 100 188C82 188 74 176 76 150C78 132 85 116 100 116z" fill="${light}"/>
    <path d="M77 154Q100 166 123 154C126 178 116 188 100 188C84 188 74 178 77 154z" fill="#f3c9ae"/><path d="M77 154Q100 166 123 154" fill="none" stroke="${dark}" stroke-width="3.5" stroke-linecap="round"/>
    <ellipse cx="66" cy="176" rx="19" ry="24" fill="${fur}"/><ellipse cx="134" cy="176" rx="19" ry="24" fill="${dark}"/>
    ${hop ? shoe(58, 201, 1, 28) + shoe(128, 203, 1, 28) : shoe(66, 203, -1, 0) + shoe(134, 203, 1, 0)}
    ${ear(76, -13)}${ear(124, 13)}
    <path d="M100 42C126 42 139 58 138 78C137 100 122 116 100 116C78 116 63 100 62 78C61 58 74 42 100 42z" fill="${fur}"/>
    <path d="M118 45C132 51 139 63 138 78C137 100 122 116 100 116C96 116 92 115 89 114C116 111 131 88 118 45z" fill="${dark}" opacity=".45"/>
    <ellipse cx="100" cy="98" rx="24" ry="17" fill="${light}"/><path d="M89 87Q100 81 111 87Q109 97 100 97Q91 97 89 87z" fill="${ink}"/>${mouth}
    <path d="M69 53C84 60 116 60 131 53L136 65C118 72 82 72 64 65z" fill="#6e1230"/><path d="M66 59C84 66 116 66 134 59" fill="none" stroke="#f7b9ca" stroke-width="3.5"/>
    ${eyes}${brows}
    <path d="${arms[mood]}" fill="none" stroke="${dark}" stroke-width="16" stroke-linecap="round"/><path d="${arms[mood]}" fill="none" stroke="${fur}" stroke-width="12" stroke-linecap="round"/>
  </g></svg>`;
}
