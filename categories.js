// Hand-picked starter categories. Run scripts/fetch-wikidata.mjs to add
// Wikidata-generated ones (written to wikidata-categories.js).
window.CATEGORIES = [
  {
    id: "magpies", shelf: "clubs", kit: ["stripes", "#151515", "#f6f6f2"], name: "The Magpies", blurb: "Black and white heroes of Tyneside",
    players: ["Alan Shearer","Jackie Milburn","Malcolm Macdonald","Hughie Gallacher","Bobby Moncur","Kevin Keegan","Peter Beardsley","Terry McDermott","Chris Waddle","Andy Cole","Les Ferdinand","David Ginola","Faustino Asprilla","Rob Lee","Philippe Albert","Steve Watson","Warren Barton","John Beresford","Pavel Srníček","Steve Howey","Lee Clark","Shay Given","Gary Speed","Nolberto Solano","Craig Bellamy","Laurent Robert","Kieron Dyer","Michael Owen","Obafemi Martins","Hatem Ben Arfa","Yohan Cabaye","Papiss Cissé","Demba Ba","Cheick Tioté","Fabricio Coloccini","Jonás Gutiérrez","Tim Krul","Moussa Sissoko","Jamaal Lascelles","Miguel Almirón","Allan Saint-Maximin","Callum Wilson","Joelinton","Bruno Guimarães","Kieran Trippier","Nick Pope","Sven Botman","Fabian Schär","Dan Burn","Sean Longstaff","Jacob Murphy","Alexander Isak","Anthony Gordon","Sandro Tonali","Shola Ameobi"]
  },
  {
    id: "blackcats", shelf: "clubs", kit: ["stripes", "#d2232a", "#f6f6f2"], name: "The Black Cats", blurb: "Red and white heroes of Wearside",
    players: ["Raich Carter","Bobby Gurney","Len Shackleton","Charlie Hurley","Jim Montgomery","Ian Porterfield","Dennis Tueart","Gary Rowell","Gary Bennett","Marco Gabbiadini","Kevin Ball","Niall Quinn","Kevin Phillips","Michael Gray","Thomas Sørensen","Stefan Schwarz","Julio Arca","Dwight Yorke","Kenwyne Jones","Djibril Cissé","Darren Bent","Asamoah Gyan","Jordan Henderson","Lee Cattermole","Craig Gordon","Phil Bardsley","Sebastian Larsson","John O'Shea","Wes Brown","Simon Mignolet","Stéphane Sessègnon","Steven Fletcher","Fabio Borini","Jermain Defoe","Patrick van Aanholt","Jordan Pickford","Lamine Koné","Aiden McGeady","Luke O'Nien","Ross Stewart","Jack Clarke","Dan Neil","Patrick Roberts","Jobe Bellingham","Chris Rigg"]
  },
  {
    id: "spireites", shelf: "clubs", kit: ["trim", "#1450a3", "#f6f6f2"], name: "The Spireites", blurb: "Heroes from the crooked spire town",
    players: ["Gordon Banks","Ernie Moss","Dave Blakey","Alan Birch","Sean Dyche","Kevin Davies","Jonathan Howard","Andy Morris","Tony Lormor","Chris Beaumont","Billy Mercer","Jamie Hewitt","Mark Jules","Darren Carr","Jack Lester","Jamie Ward","Derek Niven","Craig Westcarr","Tommy Lee","Sam Hird","Jordan Bowery","Kristian Dennis","Jamie Grimes","Liam Mandeville","Joe Quigley","Armando Dobra","Will Grigg","Tom Naylor","Mike Jones","Ryan Colclough"]
  },
  {
    id: "90s", shelf: "fun", kit: ["sash", "#2bb3a3", "#6b2fa0"], free: true, name: "Nineties Legends", blurb: "Baggy shirts, curtain haircuts and teletext",
    players: ["Alan Shearer","Eric Cantona","Dennis Bergkamp","Gianfranco Zola","Ian Wright","Roberto Baggio","Ronaldo Nazário","Zinedine Zidane","Gabriel Batistuta","Paolo Maldini","George Weah","Peter Schmeichel","Matt Le Tissier","Jürgen Klinsmann","David Ginola","Robbie Fowler","Steve McManaman","Teddy Sheringham","Andy Cole","Tony Adams","Stuart Pearce","David Seaman","Les Ferdinand","Fabrizio Ravanelli","Juninho","Hristo Stoichkov","Romário","Gheorghe Hagi","Davor Šuker","Michael Owen","Roy Keane","Paul Ince","Patrick Vieira","Emmanuel Petit","Marc Overmars","Ole Gunnar Solskjær","Ruud Gullit","Mark Hughes"]
  },
  {
    id: "hair", shelf: "fun", kit: ["hoops", "#c8763b", "#f5c244"], free: true, name: "Perms, Mullets & Barnets", blurb: "Famous for what was on their heads",
    players: ["Kevin Keegan","Chris Waddle","Carlos Valderrama","Ruud Gullit","Barry Venison","Rudi Völler","Terry McDermott","Graeme Souness","Jason Lee","Taribo West","David Seaman","Roberto Baggio","Ronaldo Nazário","Marouane Fellaini","David Luiz","Carles Puyol","Abel Xavier","Alexi Lalas","Andrea Pirlo","Zlatan Ibrahimović","Gareth Bale","Mario Balotelli","Djibril Cissé","Jack Grealish","Paul Pogba"]
  },
  {
    id: "wingers", shelf: "positions", kit: ["pitch", "wing"], free: true, name: "Wingers", blurb: "Chalk on their boots",
    players: ["Cristiano Ronaldo","Arjen Robben","Franck Ribéry","Mohamed Salah","Sadio Mané","Raheem Sterling","Eden Hazard","Luís Figo","Marc Overmars","David Ginola","Garrincha","Stanley Matthews","George Best","Chris Waddle","John Barnes","Steve McManaman","Damien Duff","Robert Pires","Ashley Young","Aaron Lennon","Theo Walcott","Riyad Mahrez","Bukayo Saka","Vinícius Júnior","Leroy Sané","Kingsley Coman","Ángel Di María","Ricardo Quaresma","Nani","Antonio Valencia","Adama Traoré","Wilfried Zaha","Jack Grealish","Khvicha Kvaratskhelia","Lamine Yamal","Shaun Wright-Phillips"]
  },
  {
    id: "keepers", shelf: "positions", kit: ["pitch", "keeper"], free: true, name: "Goalkeepers", blurb: "Number ones and cult gloves",
    players: ["Peter Schmeichel","David Seaman","Gianluigi Buffon","Iker Casillas","Manuel Neuer","Petr Čech","Edwin van der Sar","Oliver Kahn","Lev Yashin","Gordon Banks","Peter Shilton","Pat Jennings","Neville Southall","Bruce Grobbelaar","José Luis Chilavert","René Higuita","Jorge Campos","Thibaut Courtois","Alisson Becker","Ederson","David de Gea","Jordan Pickford","Hugo Lloris","Joe Hart","Brad Friedel","Tim Howard","Shay Given","Jens Lehmann","Emiliano Martínez","Jan Oblak","Marc-André ter Stegen","Gianluigi Donnarumma","Kasper Schmeichel","David James"]
  },
  {
    id: "worldcup", shelf: "icons", kit: ["hoops", "#f5c244", "#0c1a42"], free: true, name: "World Champions", blurb: "Lifted the big one",
    players: ["Pelé","Diego Maradona","Zinedine Zidane","Lionel Messi","Ronaldo Nazário","Ronaldinho","Cafu","Roberto Carlos","Rivaldo","Kylian Mbappé","Antoine Griezmann","Paul Pogba","N'Golo Kanté","Hugo Lloris","Thierry Henry","Fabien Barthez","Marcel Desailly","Lilian Thuram","Andrés Iniesta","Xavi","Iker Casillas","Sergio Ramos","Carles Puyol","David Villa","Fernando Torres","Fabio Cannavaro","Andrea Pirlo","Francesco Totti","Gianluigi Buffon","Alessandro Del Piero","Miroslav Klose","Thomas Müller","Manuel Neuer","Mario Götze","Bastian Schweinsteiger","Philipp Lahm","Bobby Moore","Geoff Hurst","Gordon Banks","Bobby Charlton","Franz Beckenbauer","Gerd Müller","Paolo Rossi","Ángel Di María","Emiliano Martínez","Julián Álvarez","Romário","Bebeto","Lothar Matthäus","Jürgen Klinsmann"]
  },
  {
    id: "prem", shelf: "leagues", kit: ["pinstripe", "#3d195b", "#f6f6f2"], free: true, name: "Top Flight Icons", blurb: "English top flight, since 1992",
    players: ["Thierry Henry","Alan Shearer","Frank Lampard","Steven Gerrard","Wayne Rooney","Cristiano Ronaldo","Didier Drogba","Sergio Agüero","Mohamed Salah","Kevin De Bruyne","Harry Kane","Erling Haaland","Patrick Vieira","Roy Keane","John Terry","Rio Ferdinand","Vincent Kompany","Paul Scholes","Eric Cantona","Dennis Bergkamp","Gianfranco Zola","Yaya Touré","David Silva","Cesc Fàbregas","Robin van Persie","Luis Suárez","Jamie Vardy","Son Heung-min","Virgil van Dijk","Ashley Cole","Gareth Bale","Eden Hazard","Michael Owen","Jermain Defoe","Jason Scotland","Matt Le Tissier","Tim Cahill","Kevin Phillips","Les Ferdinand","Gary Neville"]
  },
  {
    id: "now", shelf: "icons", kit: ["quarters", "#e83f6f", "#ffd23f"], free: true, name: "Current Stars", blurb: "The 2025/26 big names",
    players: ["Erling Haaland","Kylian Mbappé","Vinícius Júnior","Jude Bellingham","Lamine Yamal","Mohamed Salah","Harry Kane","Bukayo Saka","Cole Palmer","Phil Foden","Declan Rice","Martin Ødegaard","Pedri","Raphinha","Robert Lewandowski","Florian Wirtz","Jamal Musiala","Rodri","Federico Valverde","Alexander Isak","Bruno Fernandes","Virgil van Dijk","William Saliba","Victor Osimhen","Lautaro Martínez","Ousmane Dembélé","Khvicha Kvaratskhelia","Vitinha","Désiré Doué","Alexis Mac Allister","Trent Alexander-Arnold","Kevin De Bruyne","Bruno Guimarães","Michael Olise","Viktor Gyökeres","Pau Cubarsí","Jeremy Frimpong","Jérémy Doku"]
  },
  {
    id: "strikers", shelf: "positions", kit: ["pitch", "striker"], free: true, name: "Goal Machines", blurb: "Strikers who lived in the six-yard box",
    players: ["Alan Shearer","Thierry Henry","Ian Rush","Gary Lineker","Jimmy Greaves","Gerd Müller","Miroslav Klose","Robert Lewandowski","Zlatan Ibrahimović","Luis Suárez","Sergio Agüero","Harry Kane","Erling Haaland","Didier Drogba","Samuel Eto'o","Andriy Shevchenko","Filippo Inzaghi","Ruud van Nistelrooy","Raúl","Fernando Torres","Karim Benzema","Edinson Cavani","Gabriel Batistuta","Hernán Crespo","Christian Vieri","Romário","Michael Owen","Robbie Fowler","Andy Cole","Jermain Defoe","Wayne Rooney","Ian Wright","Teddy Sheringham","Les Ferdinand","Jamie Vardy","Jason Scotland","Emile Heskey","Dwight Yorke","Kevin Phillips","Eusébio"]
  },
  {
    id: "ballon", shelf: "icons", kit: ["pinstripe", "#0c1a42", "#f5c244"], free: true, name: "Best in the World", blurb: "Officially crowned the planet's best",
    players: ["Lionel Messi","Cristiano Ronaldo","Luka Modrić","Karim Benzema","Rodri","Ousmane Dembélé","Kaká","Ronaldinho","Fabio Cannavaro","Andriy Shevchenko","Pavel Nedvěd","Ronaldo Nazário","Michael Owen","Luís Figo","Rivaldo","Zinedine Zidane","George Weah","Matthias Sammer","Hristo Stoichkov","Roberto Baggio","Jean-Pierre Papin","Marco van Basten","Lothar Matthäus","Ruud Gullit","Igor Belanov","Michel Platini","Paolo Rossi","Karl-Heinz Rummenigge","Kevin Keegan","Allan Simonsen","Johan Cruyff","Franz Beckenbauer","Gerd Müller","George Best","Bobby Charlton","Eusébio","Denis Law","Alfredo Di Stéfano","Lev Yashin","Stanley Matthews"]
  },
  {
    id: "england", shelf: "icons", kit: ["trim", "#f6f6f2", "#c8102e"], free: true, name: "England Internationals", blurb: "Capped for England, all eras",
    players: ["Bobby Moore","Bobby Charlton","Gary Lineker","Alan Shearer","David Beckham","Wayne Rooney","Steven Gerrard","Frank Lampard","John Terry","Rio Ferdinand","Ashley Cole","Michael Owen","Paul Scholes","Harry Kane","Raheem Sterling","Jordan Henderson","Bukayo Saka","Jude Bellingham","Declan Rice","Phil Foden","Jack Grealish","Marcus Rashford","Jordan Pickford","Kyle Walker","Harry Maguire","John Stones","Stuart Pearce","Tony Adams","David Seaman","Peter Shilton","Gordon Banks","Bryan Robson","Glenn Hoddle","Kevin Keegan","Chris Waddle","John Barnes","Teddy Sheringham","Jason Scotland","Emile Heskey","Jermain Defoe","Theo Walcott","Joe Cole","Gareth Southgate","Sol Campbell","Cole Palmer","Terry Butcher"]
  },
  {
    id: "cult", shelf: "fun", kit: ["halves", "#ff8c1a", "#151515"], free: true, name: "Cult Heroes", blurb: "Loved more than their medal count suggests",
    players: ["Jay-Jay Okocha","Matt Le Tissier","Paolo Di Canio","Faustino Asprilla","Juninho","Fabrizio Ravanelli","Georgi Kinkladze","Benito Carbone","Yakubu","Nwankwo Kanu","Jason Scotland","Tony Yeboah","Duncan Ferguson","Jimmy Bullard","Rory Delap","Robbie Savage","Craig Bellamy","Dimitar Berbatov","Adel Taarabt","Mario Balotelli","Vinnie Jones","Dean Windass","Kevin Davies","Nolberto Solano","Lomana LuaLua","Andy Carroll","Emmanuel Adebayor","Grant Holt","Rickie Lambert","Glenn Murray","Charlie Austin","Troy Deeney"]
  },
  {
    id: "liverpool", shelf: "clubs", kit: ["trim", "#c8102e", "#f6f6f2"], name: "The Reds", blurb: "Legends from the red half of Merseyside",
    players: ["Kenny Dalglish","Ian Rush","Steven Gerrard","Jamie Carragher","John Barnes","Robbie Fowler","Michael Owen","Steve McManaman","Graeme Souness","Kevin Keegan","Bruce Grobbelaar","Alan Hansen","Mark Lawrenson","Phil Thompson","Emlyn Hughes","Ray Clemence","John Aldridge","Peter Beardsley","Jan Mølby","Sami Hyypiä","Xabi Alonso","Fernando Torres","Luis Suárez","Dietmar Hamann","Jerzy Dudek","Mohamed Salah","Sadio Mané","Roberto Firmino","Virgil van Dijk","Jordan Henderson","Trent Alexander-Arnold","Alisson Becker","Andrew Robertson","Pepe Reina","Dirk Kuyt","Ian St John","Roger Hunt","Phil Neal","Javier Mascherano"]
  },
  {
    id: "manutd", shelf: "clubs", kit: ["trim", "#da291c", "#151515"], name: "Red Devils", blurb: "Legends from the red half of Manchester",
    players: ["George Best","Bobby Charlton","Denis Law","Eric Cantona","Paul Scholes","David Beckham","Roy Keane","Gary Neville","Peter Schmeichel","Cristiano Ronaldo","Wayne Rooney","Rio Ferdinand","Nemanja Vidić","Bryan Robson","Mark Hughes","Steve Bruce","Gary Pallister","Denis Irwin","Ole Gunnar Solskjær","Andy Cole","Dwight Yorke","Teddy Sheringham","Ruud van Nistelrooy","Edwin van der Sar","Patrice Evra","Michael Carrick","Robin van Persie","Dimitar Berbatov","Park Ji-sung","Nicky Butt","Phil Neville","Jaap Stam","Bruno Fernandes","Marcus Rashford","David de Gea","Lee Sharpe","Paul Ince","Duncan Edwards"]
  },
  {
    id: "arsenal", shelf: "clubs", kit: ["sleeves", "#db0007", "#f6f6f2"], name: "The Gunners", blurb: "North London's red and white",
    players: ["Thierry Henry","Dennis Bergkamp","Patrick Vieira","Tony Adams","Ian Wright","Robert Pires","Freddie Ljungberg","Sol Campbell","Ashley Cole","Jens Lehmann","David Seaman","Lee Dixon","Nigel Winterburn","Steve Bould","Martin Keown","Ray Parlour","Marc Overmars","Emmanuel Petit","Nicolas Anelka","Nwankwo Kanu","Cesc Fàbregas","Robin van Persie","Gilberto Silva","Kolo Touré","Charlie George","Liam Brady","Pat Jennings","David Rocastle","Paul Merson","Alan Smith","Santi Cazorla","Mesut Özil","Alexis Sánchez","Bukayo Saka","Martin Ødegaard","Declan Rice","William Saliba","Gabriel Martinelli","Aaron Ramsey","Olivier Giroud","Pierre-Emerick Aubameyang"]
  },
  {
    id: "lilywhites", shelf: "clubs", kit: ["trim", "#f6f6f2", "#132257"], name: "The Lilywhites", blurb: "Navy and white heroes of North London",
    players: ["Danny Blanchflower","Dave Mackay","Bobby Smith","Cliff Jones","John White","Jimmy Greaves","Pat Jennings","Alan Gilzean","Martin Chivers","Steve Perryman","Glenn Hoddle","Ossie Ardiles","Ricardo Villa","Steve Archibald","Garth Crooks","Graham Roberts","Chris Hughton","Clive Allen","Paul Allen","Gary Mabbutt","Chris Waddle","Gary Lineker","Teddy Sheringham","Jürgen Klinsmann","Darren Anderton","Sol Campbell","David Ginola","Les Ferdinand","Robbie Keane","Jermain Defoe","Ledley King","Michael Carrick","Dimitar Berbatov","Aaron Lennon","Heurelho Gomes","Luka Modrić","Gareth Bale","Rafael van der Vaart","Jason Scotland","Jan Vertonghen","Hugo Lloris","Kyle Walker","Danny Rose","Toby Alderweireld","Mousa Dembélé","Christian Eriksen","Dele Alli","Harry Kane","Son Heung-min","Dejan Kulusevski","Cristian Romero","Pedro Porro","James Maddison","Micky van de Ven","Dominic Solanke","Brennan Johnson","Pape Matar Sarr","Jermaine Jenas"]
  },
  {
    id: "hammers", shelf: "clubs", kit: ["sleeves", "#7a263a", "#5fb8e6"], name: "The Hammers", blurb: "Claret and blue heroes of East London",
    players: ["Bobby Moore","Geoff Hurst","Martin Peters","Trevor Brooking","Billy Bonds","Frank Lampard Sr.","Alan Devonshire","Alvin Martin","Ray Stewart","Phil Parkes","Tony Cottee","Frank McAvennie","Tony Gale","Julian Dicks","Ludek Miklosko","Iain Dowie","Steve Lomas","Eyal Berkovic","John Hartson","Ian Wright","Paolo Di Canio","Trevor Sinclair","Shaka Hislop","David James","Rio Ferdinand","Frank Lampard","Joe Cole","Michael Carrick","Jermain Defoe","Glen Johnson","Teddy Sheringham","Marlon Harewood","Bobby Zamora","Dean Ashton","Carlos Tevez","Javier Mascherano","Matthew Upson","Robert Green","Scott Parker","Mark Noble","Kevin Nolan","Andy Carroll","Winston Reid","Dimitri Payet","Manuel Lanzini","Aaron Cresswell","Michail Antonio","Marko Arnautović","Declan Rice","Łukasz Fabiański","Tomáš Souček","Jarrod Bowen","Saïd Benrahma","Vladimír Coufal","Lucas Paquetá","Mohammed Kudus","Emerson Palmieri"]
  },
  {
    id: "eagles", shelf: "clubs", kit: ["stripes", "#1b458f", "#c4122e"], name: "The Eagles", blurb: "Red and blue heroes of South London",
    players: ["Jim Cannon","Peter Taylor","Kenny Sansom","Vince Hilaire","Steve Coppell","Ian Wright","Mark Bright","Geoff Thomas","Andy Gray","John Salako","Nigel Martyn","Eric Young","Andy Thorn","Alan Pardew","Gareth Southgate","Chris Armstrong","Attilio Lombardo","Neil Shipperley","Dougie Freedman","Clinton Morrison","Andrew Johnson","Ben Watson","Julián Speroni","Victor Moses","Nathaniel Clyne","Wilfried Zaha","Glenn Murray","Yannick Bolasie","Mile Jedinak","Jason Puncheon","Scott Dann","Joel Ward","Christian Benteke","Andros Townsend","Luka Milivojević","James McArthur","Patrick van Aanholt","Mamadou Sakho","Aaron Wan-Bissaka","Vicente Guaita","Jordan Ayew","Cheikhou Kouyaté","Michael Olise","Eberechi Eze","Marc Guéhi","Tyrick Mitchell","Odsonne Édouard","Jean-Philippe Mateta","Dean Henderson","Adam Wharton","Daniel Muñoz","Ismaïla Sarr","Eddie Nketiah"]
  },
  {
    id: "defenders", shelf: "positions", kit: ["pitch", "defence"], free: true, name: "Brick Walls", blurb: "Defenders who took no prisoners",
    players: ["Franco Baresi","Paolo Maldini","Franz Beckenbauer","Bobby Moore","Fabio Cannavaro","Alessandro Nesta","Carles Puyol","Sergio Ramos","Virgil van Dijk","John Terry","Rio Ferdinand","Nemanja Vidić","Tony Adams","Sol Campbell","Jaap Stam","Marcel Desailly","Lilian Thuram","Roberto Carlos","Cafu","Ashley Cole","Gary Neville","Philipp Lahm","Dani Alves","Marcelo","Javier Zanetti","Vincent Kompany","Stuart Pearce","Jamie Carragher","Ledley King","Martin Keown","Steve Bruce","Gary Pallister","Rúben Dias","Trent Alexander-Arnold","Andrew Robertson","Kyle Walker","Thiago Silva","Giorgio Chiellini","Mats Hummels","Fernando Hierro"]
  },
  {
    id: "midfield", shelf: "positions", kit: ["pitch", "midfield"], free: true, name: "Midfield Maestros", blurb: "Engine rooms and playmakers",
    players: ["Zinedine Zidane","Andrés Iniesta","Xavi","Andrea Pirlo","Luka Modrić","Steven Gerrard","Frank Lampard","Paul Scholes","Roy Keane","Patrick Vieira","Claude Makélélé","Michael Ballack","Clarence Seedorf","Kaká","Juan Román Riquelme","Xabi Alonso","Sergio Busquets","Toni Kroos","Kevin De Bruyne","David Silva","Yaya Touré","N'Golo Kanté","Bryan Robson","Glenn Hoddle","David Platt","Matt Le Tissier","Cesc Fàbregas","Michael Carrick","Rodri","Declan Rice","Jude Bellingham","Bruno Fernandes","Martin Ødegaard","Pedri","Lothar Matthäus","Johan Neeskens","Gennaro Gattuso","Edgar Davids","Keira Walsh","İlkay Gündoğan"]
  },
  {
    id: "gaffers", shelf: "icons", kit: ["sash", "#151515", "#f5c244"], free: true, name: "The Gaffers", blurb: "Famous faces in the dugout",
    players: ["Alex Ferguson","Arsène Wenger","José Mourinho","Pep Guardiola","Jürgen Klopp","Brian Clough","Bill Shankly","Bob Paisley","Matt Busby","Alf Ramsey","Kevin Keegan","Harry Redknapp","Sam Allardyce","Neil Warnock","Tony Pulis","Claudio Ranieri","Carlo Ancelotti","Rafael Benítez","Mauricio Pochettino","Antonio Conte","Diego Simeone","Johan Cruyff","Arrigo Sacchi","Gareth Southgate","Sven-Göran Eriksson","Graham Taylor","Terry Venables","Bobby Robson","Roy Hodgson","David Moyes","Mikel Arteta","Thomas Tuchel","Sarina Wiegman","Emma Hayes","Ian Holloway","Martin O'Neill","Kenny Dalglish","Howard Wilkinson","Joe Royle","Ron Atkinson"]
  },
  {
    id: "second", shelf: "leagues", kit: ["hoops", "#1d6fb8", "#f6f6f2"], free: true, name: "Second Tier Heroes", blurb: "Kings of the second tier",
    players: ["Billy Sharp","Jordan Rhodes","Glenn Murray","Ross McCormack","Troy Deeney","Teemu Pukki","Aleksandar Mitrović","Ivan Toney","Dwight Gayle","Chris Wood","Lewis Grabban","Tom Cairney","Kevin Phillips","Grant Holt","Charlie Austin","Chris Martin","Kieffer Moore","Andre Gray","Britt Assombalonga","Benik Afobe","Che Adams","Matěj Vydra","Jarrod Bowen","Ollie Watkins","Eberechi Eze","Kalvin Phillips","Pablo Hernández","Patrick Bamford","Callum Wilson","Jack Grealish","Joel Piroe","Adam Armstrong","Ben Brereton Díaz","Emiliano Buendía","Said Benrahma","Jay Rodriguez","Sam Vokes","Ashley Barnes"]
  },
  {
    id: "lower", shelf: "leagues", kit: ["halves", "#2a8f4f", "#f5c244"], free: true, name: "Lower League Legends", blurb: "Heroes of the third and fourth tiers",
    players: ["Adebayo Akinfenwa","Will Grigg","Jermaine Beckford","Rickie Lambert","Ivan Toney","Jonson Clarke-Harris","Ian Henderson","John Marquis","Billy Sharp","Jordan Rhodes","Grant Holt","Kevin Ellison","Paul Mullin","Freddy Eastwood","Elliot Lee","Kieran Agard","Matt Godden","Ollie Watkins","Jamie Cureton","Dean Windass","Jimmy Bullard","Leon Clarke","Jordan Hugill","Scott Hogan","Joe Garner","Jason Scotland","Adam Le Fondre","Ryan Lowe","Clayton Donaldson","Tom Eaves"]
  },
  {
    id: "spain", shelf: "leagues", kit: ["stripes", "#c60b1e", "#ffc400"], name: "Spanish Greats", blurb: "Stars of the Spanish top flight",
    players: ["Lionel Messi","Cristiano Ronaldo","Zinedine Zidane","Ronaldo Nazário","Raúl","Xavi","Andrés Iniesta","Carles Puyol","Sergio Ramos","Iker Casillas","Luís Figo","Rivaldo","Ronaldinho","Samuel Eto'o","Thierry Henry","David Villa","Fernando Torres","Antoine Griezmann","Luis Suárez","Neymar","Karim Benzema","Gareth Bale","Luka Modrić","Toni Kroos","Diego Forlán","Sergio Agüero","Radamel Falcao","Johan Cruyff","Alfredo Di Stéfano","Ferenc Puskás","Hristo Stoichkov","Michael Laudrup","Romário","Fernando Hierro","Joaquín","Gaizka Mendieta","Vinícius Júnior","Jude Bellingham","Lamine Yamal","Robert Lewandowski","Pedri","Kylian Mbappé"]
  },
  {
    id: "italy", shelf: "leagues", kit: ["trim", "#1f5fbf", "#f6f6f2"], name: "Italian Greats", blurb: "Stars of the Italian top flight",
    players: ["Paolo Maldini","Franco Baresi","Alessandro Del Piero","Francesco Totti","Roberto Baggio","Andrea Pirlo","Gianluigi Buffon","Fabio Cannavaro","Alessandro Nesta","Diego Maradona","Marco van Basten","Ruud Gullit","Frank Rijkaard","Michel Platini","Gabriel Batistuta","Andriy Shevchenko","Kaká","Zlatan Ibrahimović","Ronaldo Nazário","Christian Vieri","Filippo Inzaghi","Hernán Crespo","Gianfranco Zola","Pavel Nedvěd","Zinedine Zidane","Javier Zanetti","Clarence Seedorf","Gennaro Gattuso","Daniele De Rossi","Giorgio Chiellini","Paulo Dybala","Lautaro Martínez","Victor Osimhen","Khvicha Kvaratskhelia","Gianluca Vialli","Roberto Mancini","Paolo Rossi","Lothar Matthäus","David Platt","Marco Materazzi","Antonio Di Natale","Ciro Immobile"]
  },
  {
    id: "germany", shelf: "leagues", kit: ["hoops", "#151515", "#dd0000"], name: "German Greats", blurb: "Stars of the German top flight",
    players: ["Franz Beckenbauer","Gerd Müller","Karl-Heinz Rummenigge","Lothar Matthäus","Jürgen Klinsmann","Rudi Völler","Oliver Kahn","Manuel Neuer","Philipp Lahm","Bastian Schweinsteiger","Thomas Müller","Robert Lewandowski","Arjen Robben","Franck Ribéry","Michael Ballack","Miroslav Klose","Marco Reus","Mats Hummels","Erling Haaland","Jadon Sancho","Jude Bellingham","Kevin Keegan","Owen Hargreaves","Harry Kane","Jamal Musiala","Florian Wirtz","Pierre-Emerick Aubameyang","Mario Götze","Toni Kroos","Matthias Sammer","Andreas Möller","Uwe Seeler","Sepp Maier","Paul Breitner","Mesut Özil","Claudio Pizarro","Giovane Élber","Lukas Podolski","Xabi Alonso","Christian Pulisic"]
  }
];
