// The cities there are, with where they lie. Nothing is asked of a server: the browser knows its time zone, and each time
// zone has its city.

/** How a city is built: old Europe, the south of it, American high-rises, Asian towers, or flat roofs and domes. */
export type Build = "old" | "south" | "high" | "towers" | "flat";
export type Shore = "river" | "coast" | "street";

export type City = {
	readonly name: string;
	/** As German has it, where that differs. */
	readonly german?: string;
	readonly country: string;
	readonly latitude: number;
	readonly longitude: number;
	readonly zone: string;
	readonly build: Build;
	/** 1 to 3. */
	readonly size: number;
	readonly shore: Shore;
	/** What lies behind it. */
	readonly behind: "plain" | "hills" | "mountains";
};

const BUILDS: Readonly<Record<string, Build>> = { o: "old", s: "south", h: "high", t: "towers", f: "flat" };
const SHORES: Readonly<Record<string, Shore>> = { r: "river", c: "coast", s: "street" };
const BEHIND: Readonly<Record<string, City["behind"]>> = { p: "plain", h: "hills", m: "mountains" };

/** Zone: then its cities. Name, the German one, country, latitude, longitude, and build, size, shore and what lies behind. */
const LIST = `
Europe/Vienna:Vienna=Wien,AT,48.21,16.37,o2rh;Graz,AT,47.07,15.44,o1rh;Linz,AT,48.31,14.29,o1rh;Salzburg,AT,47.8,13.04,o1rm;Innsbruck,AT,47.27,11.39,o1rm;Klagenfurt,AT,46.62,14.31,o1sm;Bregenz,AT,47.5,9.75,o1cm
Europe/Berlin:Berlin,DE,52.52,13.4,o3rp;Hamburg,DE,53.55,9.99,o2rp;Munich=München,DE,48.14,11.58,o2rm;Cologne=Köln,DE,50.94,6.96,o2rp;Frankfurt,DE,50.11,8.68,h2rh;Stuttgart,DE,48.78,9.18,o2sh;Düsseldorf,DE,51.23,6.78,o2rp;Leipzig,DE,51.34,12.37,o1sp;Dresden,DE,51.05,13.74,o1rh;Nuremberg=Nürnberg,DE,49.45,11.08,o1rp;Hanover=Hannover,DE,52.37,9.73,o1sp;Bremen,DE,53.08,8.8,o1rp;Freiburg,DE,48,7.84,o1sh
Europe/Zurich:Zurich=Zürich,CH,47.37,8.54,o1cm;Geneva=Genf,CH,46.2,6.14,o1cm;Basel,CH,47.56,7.59,o1rh;Bern,CH,46.95,7.45,o1rm;Lausanne,CH,46.52,6.63,o1cm
Europe/Vaduz:Vaduz,LI,47.14,9.52,o1sm
Europe/Paris:Paris,FR,48.86,2.35,o3rp;Lyon,FR,45.76,4.84,o2rh;Marseille,FR,43.3,5.37,s2ch;Toulouse,FR,43.6,1.44,s2rp;Nice=Nizza,FR,43.7,7.27,s1cm;Bordeaux,FR,44.84,-0.58,o1rp;Strasbourg=Straßburg,FR,48.57,7.75,o1rh;Nantes,FR,47.22,-1.55,o1rp;Lille,FR,50.63,3.06,o1sp
Europe/London:London,GB,51.51,-0.13,o3rp;Manchester,GB,53.48,-2.24,h1sh;Birmingham,GB,52.49,-1.9,h1sp;Edinburgh,GB,55.95,-3.19,o1ch;Glasgow,GB,55.86,-4.25,o1rh;Bristol,GB,51.45,-2.59,o1rh;Liverpool,GB,53.41,-2.98,o1rp;Leeds,GB,53.8,-1.55,o1sh;Cardiff,GB,51.48,-3.18,o1ch;Belfast,GB,54.6,-5.93,o1ch
Europe/Dublin:Dublin,IE,53.35,-6.26,o1rh;Cork,IE,51.9,-8.47,o1rh
Europe/Amsterdam:Amsterdam,NL,52.37,4.9,o2rp;Rotterdam,NL,51.92,4.48,h1rp;The Hague=Den Haag,NL,52.08,4.31,o1cp;Utrecht,NL,52.09,5.12,o1rp
Europe/Brussels:Brussels=Brüssel,BE,50.85,4.35,o2sp;Antwerp=Antwerpen,BE,51.22,4.4,o1rp;Ghent=Gent,BE,51.05,3.72,o1rp
Europe/Luxembourg:Luxembourg=Luxemburg,LU,49.61,6.13,o1rh
Europe/Copenhagen:Copenhagen=Kopenhagen,DK,55.68,12.57,o2cp;Aarhus,DK,56.16,10.2,o1cp
Europe/Stockholm:Stockholm,SE,59.33,18.07,o2cp;Gothenburg=Göteborg,SE,57.71,11.97,o1ch;Malmö,SE,55.6,13,o1cp
Europe/Oslo:Oslo,NO,59.91,10.75,o1ch;Bergen,NO,60.39,5.32,o1cm;Tromsø,NO,69.65,18.96,o1cm
Arctic/Longyearbyen:Longyearbyen,SJ,78.22,15.65,o1cm
Europe/Helsinki:Helsinki,FI,60.17,24.94,o1cp;Tampere,FI,61.5,23.76,o1cp
Europe/Mariehamn:Mariehamn,AX,60.1,19.94,o1cp
Atlantic/Reykjavik:Reykjavik,IS,64.15,-21.94,o1cm
Atlantic/Faroe:Tórshavn,FO,62.01,-6.77,o1ch
Europe/Tallinn:Tallinn,EE,59.44,24.75,o1cp
Europe/Riga:Riga,LV,56.95,24.11,o1rp
Europe/Vilnius:Vilnius,LT,54.69,25.28,o1rh
Europe/Warsaw:Warsaw=Warschau,PL,52.23,21.01,h2rp;Kraków=Krakau,PL,50.06,19.94,o1rh;Wrocław=Breslau,PL,51.11,17.04,o1rp;Gdańsk=Danzig,PL,54.35,18.65,o1cp;Poznań=Posen,PL,52.41,16.93,o1rp
Europe/Prague:Prague=Prag,CZ,50.09,14.42,o2rh;Brno=Brünn,CZ,49.2,16.61,o1sh
Europe/Bratislava:Bratislava=Pressburg,SK,48.15,17.11,o1rh;Košice=Kaschau,SK,48.72,21.26,o1sh
Europe/Budapest:Budapest,HU,47.5,19.04,o2rh;Debrecen,HU,47.53,21.63,o1sp
Europe/Ljubljana:Ljubljana=Laibach,SI,46.06,14.51,o1rm;Maribor=Marburg,SI,46.55,15.65,o1rh
Europe/Zagreb:Zagreb=Agram,HR,45.81,15.98,o1sh;Split,HR,43.51,16.44,s1cm;Dubrovnik,HR,42.65,18.09,s1cm
Europe/Belgrade:Belgrade=Belgrad,RS,44.79,20.45,o2rh
Europe/Sarajevo:Sarajevo,BA,43.86,18.41,s1rm
Europe/Podgorica:Podgorica,ME,42.44,19.26,s1rm
Europe/Skopje:Skopje,MK,42,21.43,s1rm
Europe/Tirane:Tirana,AL,41.33,19.82,s1sm
Europe/Sofia:Sofia,BG,42.7,23.32,o2sm;Varna=Warna,BG,43.21,27.91,s1ch
Europe/Bucharest:Bucharest=Bukarest,RO,44.43,26.1,o2sp;Cluj-Napoca=Klausenburg,RO,46.77,23.59,o1sh;Timișoara=Temeswar,RO,45.75,21.23,o1rp
Europe/Chisinau:Chișinău,MD,47.01,28.86,o1sp
Europe/Kyiv:Kyiv=Kiew,UA,50.45,30.52,o3rh;Lviv=Lemberg,UA,49.84,24.03,o1sh;Odesa=Odessa,UA,46.48,30.73,s1cp
Europe/Minsk:Minsk,BY,53.9,27.57,o2rp
Europe/Moscow:Moscow=Moskau,RU,55.76,37.62,h3rp;Saint Petersburg=Sankt Petersburg,RU,59.93,30.34,o3rp
Europe/Rome:Rome=Rom,IT,41.9,12.5,s3rh;Milan=Mailand,IT,45.46,9.19,o2sm;Naples=Neapel,IT,40.85,14.27,s2cm;Turin,IT,45.07,7.69,o2rm;Florence=Florenz,IT,43.77,11.26,s1rh;Venice=Venedig,IT,45.44,12.32,s1cp;Bologna,IT,44.49,11.34,s1sh;Palermo,IT,38.12,13.36,s1cm;Bolzano=Bozen,IT,46.5,11.35,o1rm;Trieste=Triest,IT,45.65,13.77,s1ch
Europe/Vatican:Vatican City=Vatikanstadt,VA,41.9,12.45,s2rh
Europe/San_Marino:San Marino,SM,43.94,12.45,s1sm
Europe/Malta:Valletta,MT,35.9,14.51,f1cp
Europe/Monaco:Monaco,MC,43.74,7.42,h1cm
Europe/Madrid:Madrid,ES,40.42,-3.7,s3sm;Barcelona,ES,41.39,2.17,s3ch;Valencia,ES,39.47,-0.38,s2cp;Seville=Sevilla,ES,37.39,-5.98,s2rp;Bilbao,ES,43.26,-2.93,o1rh;Málaga,ES,36.72,-4.42,s1cm;Palma,ES,39.57,2.65,s1cm
Atlantic/Canary:Las Palmas,ES,28.12,-15.43,s1cm
Europe/Andorra:Andorra la Vella,AD,42.51,1.52,s1sm
Europe/Gibraltar:Gibraltar,GI,36.14,-5.35,s1cm
Europe/Lisbon:Lisbon=Lissabon,PT,38.72,-9.14,s2rh;Porto,PT,41.15,-8.61,s1rh
Atlantic/Madeira:Funchal,PT,32.65,-16.91,s1cm
Atlantic/Azores:Ponta Delgada,PT,37.74,-25.67,s1ch
Europe/Athens:Athens=Athen,GR,37.98,23.73,s3ch;Thessaloniki,GR,40.64,22.94,s2ch
Asia/Nicosia:Nicosia=Nikosia,CY,35.17,33.36,s1sm
Europe/Istanbul:Istanbul,TR,41.01,28.98,s3ch;Ankara,TR,39.93,32.86,s2sh;Izmir,TR,38.42,27.14,s2cm;Antalya,TR,36.9,30.7,s1cm
Asia/Tbilisi:Tbilisi=Tiflis,GE,41.72,44.79,s1rm
Asia/Yerevan:Yerevan=Eriwan,AM,40.18,44.51,s1sm
Asia/Baku:Baku,AZ,40.41,49.87,h2ch
Asia/Jerusalem:Jerusalem,IL,31.77,35.21,f1sh;Tel Aviv,IL,32.09,34.78,h2cp;Haifa,IL,32.79,34.99,f1ch
Asia/Hebron:Ramallah,PS,31.9,35.2,f1sh
Asia/Beirut:Beirut,LB,33.89,35.5,f2cm
Asia/Damascus:Damascus=Damaskus,SY,33.51,36.29,f2sm
Asia/Amman:Amman,JO,31.96,35.95,f2sh
Asia/Baghdad:Baghdad=Bagdad,IQ,33.31,44.37,f3rp;Erbil,IQ,36.19,44.01,f1sm
Asia/Riyadh:Riyadh=Riad,SA,24.71,46.68,f3sp;Jeddah=Dschidda,SA,21.49,39.19,f2cp
Asia/Kuwait:Kuwait City=Kuwait-Stadt,KW,29.38,47.99,h2cp
Asia/Bahrain:Manama,BH,26.23,50.59,h1cp
Asia/Qatar:Doha,QA,25.29,51.53,h2cp
Asia/Dubai:Dubai,AE,25.2,55.27,h3cp;Abu Dhabi,AE,24.45,54.38,h2cp
Asia/Muscat:Muscat=Maskat,OM,23.59,58.41,f1cm
Asia/Aden:Aden,YE,12.79,45.02,f1cm
Asia/Tehran:Tehran=Teheran,IR,35.69,51.39,f3sm;Isfahan,IR,32.65,51.67,f2rm
Asia/Kabul:Kabul,AF,34.56,69.21,f2sm
Asia/Karachi:Karachi,PK,24.86,67.01,f3cp;Lahore,PK,31.55,74.34,f3rp;Islamabad,PK,33.68,73.05,f1sm
Asia/Kolkata:Mumbai,IN,19.08,72.88,t3cp;Delhi,IN,28.61,77.21,f3rp;Bengaluru=Bangalore,IN,12.97,77.59,t3sp;Kolkata=Kalkutta,IN,22.57,88.36,f3rp;Chennai,IN,13.08,80.27,f3cp;Hyderabad,IN,17.39,78.49,f3sh;Pune,IN,18.52,73.86,t2sh;Goa,IN,15.49,73.83,s1ch
Asia/Colombo:Colombo,LK,6.93,79.86,t1cp
Indian/Maldives:Malé,MV,4.18,73.51,t1cp
Asia/Kathmandu:Kathmandu,NP,27.72,85.32,f1sm
Asia/Thimphu:Thimphu,BT,27.47,89.64,f1sm
Asia/Dhaka:Dhaka,BD,23.81,90.41,t3rp
Asia/Tashkent:Tashkent=Taschkent,UZ,41.3,69.24,f2sm
Asia/Samarkand:Samarkand,UZ,39.65,66.96,f1sm
Asia/Ashgabat:Ashgabat=Aschgabat,TM,37.96,58.33,f1sm
Asia/Dushanbe:Dushanbe=Duschanbe,TJ,38.56,68.79,f1rm
Asia/Bishkek:Bishkek=Bischkek,KG,42.87,74.57,o1sm
Asia/Almaty:Almaty,KZ,43.24,76.89,o2sm;Astana,KZ,51.17,71.43,h1rp
Asia/Yekaterinburg:Yekaterinburg=Jekaterinburg,RU,56.84,60.61,h1rp
Asia/Novosibirsk:Novosibirsk=Nowosibirsk,RU,55.03,82.92,o2rp
Asia/Vladivostok:Vladivostok=Wladiwostok,RU,43.12,131.89,o1ch
Asia/Ulaanbaatar:Ulaanbaatar=Ulan-Bator,MN,47.89,106.91,o1sm
Asia/Shanghai:Shanghai=Schanghai,CN,31.23,121.47,t3rp;Beijing=Peking,CN,39.9,116.41,t3sm;Shenzhen,CN,22.54,114.06,t3ch;Guangzhou,CN,23.13,113.26,t3rp;Chengdu,CN,30.57,104.07,t3rm;Hangzhou,CN,30.27,120.16,t2ch;Wuhan,CN,30.59,114.31,t3rp;Xi’an,CN,34.34,108.94,t2sm
Asia/Hong_Kong:Hong Kong=Hongkong,HK,22.32,114.17,t3cm
Asia/Macau:Macau,MO,22.2,113.54,t2ch
Asia/Taipei:Taipei=Taipeh,TW,25.03,121.57,t2rm;Kaohsiung,TW,22.63,120.3,t2cp
Asia/Seoul:Seoul,KR,37.57,126.98,t3rm;Busan,KR,35.18,129.08,t2cm
Asia/Pyongyang:Pyongyang=Pjöngjang,KP,39.04,125.76,t1rh
Asia/Tokyo:Tokyo=Tokio,JP,35.68,139.69,t3cm;Osaka,JP,34.69,135.5,t3rh;Kyoto,JP,35.01,135.77,o1rh;Sapporo,JP,43.06,141.35,t2sm;Fukuoka,JP,33.59,130.4,t2ch;Nagoya,JP,35.18,136.91,t2cp
Asia/Manila:Manila,PH,14.6,120.98,t3cp;Cebu,PH,10.32,123.89,t1ch
Asia/Bangkok:Bangkok,TH,13.76,100.5,t3rp;Chiang Mai,TH,18.79,98.98,s1sm
Asia/Vientiane:Vientiane,LA,17.98,102.63,s1rp
Asia/Phnom_Penh:Phnom Penh,KH,11.56,104.92,t1rp
Asia/Ho_Chi_Minh:Ho Chi Minh City=Ho-Chi-Minh-Stadt,VN,10.82,106.63,t3rp;Hanoi,VN,21.03,105.85,t2rp;Da Nang,VN,16.05,108.2,t1cm
Asia/Yangon:Yangon=Rangun,MM,16.87,96.2,f2rp
Asia/Kuala_Lumpur:Kuala Lumpur,MY,3.14,101.69,t2sh;Penang,MY,5.41,100.34,t1ch
Asia/Singapore:Singapore=Singapur,SG,1.35,103.82,t3cp
Asia/Brunei:Bandar Seri Begawan,BN,4.9,114.94,f1rh
Asia/Jakarta:Jakarta,ID,-6.21,106.85,t3cp;Bandung,ID,-6.92,107.62,t1sm
Asia/Makassar:Denpasar,ID,-8.65,115.22,s1cm
Asia/Jayapura:Jayapura,ID,-2.53,140.72,s1ch
Asia/Dili:Dili,TL,-8.56,125.56,s1cm
Australia/Perth:Perth,AU,-31.95,115.86,h2rp
Australia/Darwin:Darwin,AU,-12.46,130.84,h1cp
Australia/Adelaide:Adelaide,AU,-34.93,138.6,h1sh
Australia/Brisbane:Brisbane,AU,-27.47,153.03,h2rh
Australia/Sydney:Sydney,AU,-33.87,151.21,h3cp;Canberra,AU,-35.28,149.13,h1ch
Australia/Melbourne:Melbourne,AU,-37.81,144.96,h3rp
Australia/Hobart:Hobart,AU,-42.88,147.33,o1cm
Pacific/Auckland:Auckland,NZ,-36.85,174.76,h2ch;Wellington,NZ,-41.29,174.78,h1ch;Christchurch,NZ,-43.53,172.64,o1sm
Pacific/Fiji:Suva,FJ,-18.14,178.44,s1ch
Pacific/Port_Moresby:Port Moresby,PG,-9.44,147.18,s1ch
Pacific/Noumea:Nouméa,NC,-22.27,166.44,s1ch
Pacific/Tahiti:Papeete,PF,-17.54,-149.57,s1cm
Pacific/Tongatapu:Nukuʻalofa,TO,-21.14,-175.2,s1cp
Pacific/Apia:Apia,WS,-13.83,-171.77,s1ch
Pacific/Guam:Hagåtña,GU,13.48,144.75,s1ch
Pacific/Honolulu:Honolulu,US,21.31,-157.86,h2cm
America/Anchorage:Anchorage,US,61.22,-149.9,h1cm
America/Los_Angeles:Los Angeles,US,34.05,-118.24,h3sm;San Francisco,US,37.77,-122.42,h2ch;Seattle,US,47.61,-122.33,h2cm;San Diego,US,32.72,-117.16,h2cp;Portland,US,45.52,-122.68,h1rm;Las Vegas,US,36.17,-115.14,h1sm
America/Vancouver:Vancouver,CA,49.28,-123.12,h2cm;Victoria,CA,48.43,-123.37,o1cm
America/Phoenix:Phoenix,US,33.45,-112.07,h2sm
America/Denver:Denver,US,39.74,-104.99,h2sm;Salt Lake City,US,40.76,-111.89,h1sm
America/Edmonton:Calgary,CA,51.04,-114.07,h2rm;Edmonton,CA,53.55,-113.49,h1rp
America/Chicago:Chicago,US,41.88,-87.63,h3cp;Houston,US,29.76,-95.37,h3sp;Dallas,US,32.78,-96.8,h3sp;Austin,US,30.27,-97.74,h2rh;New Orleans,US,29.95,-90.07,h1rp;Minneapolis,US,44.98,-93.27,h2rp;Nashville,US,36.16,-86.78,h1rh
America/Winnipeg:Winnipeg,CA,49.9,-97.14,h1rp
America/New_York:New York,US,40.71,-74.01,h3rp;Boston,US,42.36,-71.06,h2cp;Washington,US,38.91,-77.04,o2rp;Philadelphia,US,39.95,-75.17,h2rp;Miami,US,25.76,-80.19,h2cp;Atlanta,US,33.75,-84.39,h2sp;Pittsburgh,US,40.44,-80,h1rh
America/Detroit:Detroit,US,42.33,-83.05,h2rp
America/Toronto:Toronto,CA,43.65,-79.38,h3cp;Montreal,CA,45.5,-73.57,h2rh;Ottawa,CA,45.42,-75.7,o1rp;Quebec City=Québec,CA,46.81,-71.21,o1rh
America/Halifax:Halifax,CA,44.65,-63.58,h1cp
America/St_Johns:St. John’s,CA,47.56,-52.71,o1ch
America/Nuuk:Nuuk,GL,64.18,-51.72,o1cm
Atlantic/Bermuda:Hamilton,BM,32.29,-64.78,s1cp
America/Nassau:Nassau,BS,25.05,-77.36,s1cp
America/Havana:Havana=Havanna,CU,23.11,-82.37,s2cp
America/Jamaica:Kingston,JM,17.97,-76.79,s1cm
America/Santo_Domingo:Santo Domingo,DO,18.49,-69.93,s2cp
America/Port-au-Prince:Port-au-Prince,HT,18.59,-72.31,s1cm
America/Puerto_Rico:San Juan,PR,18.47,-66.11,h1cp
America/Barbados:Bridgetown,BB,13.1,-59.61,s1cp
America/Port_of_Spain:Port of Spain,TT,10.65,-61.5,h1ch
America/Mexico_City:Mexico City=Mexiko-Stadt,MX,19.43,-99.13,h3sm;Guadalajara,MX,20.66,-103.35,s2sh
America/Monterrey:Monterrey,MX,25.69,-100.32,h2sm
America/Cancun:Cancún,MX,21.16,-86.85,h1cp
America/Tijuana:Tijuana,MX,32.51,-117.04,s1ch
America/Guatemala:Guatemala City=Guatemala-Stadt,GT,14.63,-90.51,s2sm
America/Belize:Belize City,BZ,17.5,-88.2,s1cp
America/El_Salvador:San Salvador,SV,13.69,-89.22,s1sm
America/Tegucigalpa:Tegucigalpa,HN,14.07,-87.19,s1sh
America/Managua:Managua,NI,12.11,-86.24,s1cm
America/Costa_Rica:San José,CR,9.93,-84.09,s1sm
America/Panama:Panama City=Panama-Stadt,PA,8.98,-79.52,h2cp
America/Bogota:Bogotá,CO,4.71,-74.07,h3sm;Medellín,CO,6.24,-75.58,h2rm;Cartagena,CO,10.39,-75.48,s1cp
America/Caracas:Caracas,VE,10.48,-66.9,h2sm
America/Guayaquil:Quito,EC,-0.18,-78.47,s2sm;Guayaquil,EC,-2.19,-79.89,s2rp
America/Lima:Lima,PE,-12.05,-77.04,s3ch;Cusco,PE,-13.53,-71.97,s1sm
America/La_Paz:La Paz,BO,-16.49,-68.12,s2sm
America/Asuncion:Asunción,PY,-25.26,-57.58,s1rp
America/Santiago:Santiago,CL,-33.45,-70.67,h3sm;Valparaíso,CL,-33.05,-71.61,s1ch
America/Argentina/Buenos_Aires:Buenos Aires,AR,-34.6,-58.38,h3rp
America/Argentina/Cordoba:Córdoba,AR,-31.42,-64.18,s2sh
America/Argentina/Mendoza:Mendoza,AR,-32.89,-68.85,s1sm
America/Argentina/Ushuaia:Ushuaia,AR,-54.8,-68.3,o1cm
America/Montevideo:Montevideo,UY,-34.9,-56.16,h1cp
America/Sao_Paulo:São Paulo,BR,-23.55,-46.63,h3sp;Rio de Janeiro,BR,-22.91,-43.17,h3cm;Brasília,BR,-15.79,-47.88,h1cp;Belo Horizonte,BR,-19.92,-43.94,h2sh;Porto Alegre,BR,-30.03,-51.22,h1rp;Curitiba,BR,-25.43,-49.27,h2sp
America/Bahia:Salvador,BR,-12.97,-38.5,h1cp
America/Recife:Recife,BR,-8.05,-34.88,h2cp
America/Fortaleza:Fortaleza,BR,-3.73,-38.53,h2cp
America/Manaus:Manaus,BR,-3.12,-60.02,h1rp
America/Paramaribo:Paramaribo,SR,5.85,-55.2,o1rp
America/Guyana:Georgetown,GY,6.8,-58.16,s1cp
America/Cayenne:Cayenne,GF,4.92,-52.31,s1cp
Africa/Cairo:Cairo=Kairo,EG,30.04,31.24,f3rp;Alexandria,EG,31.2,29.92,f2cp
Africa/Tripoli:Tripoli=Tripolis,LY,32.89,13.19,f1cp
Africa/Tunis:Tunis,TN,36.81,10.18,f1ch
Africa/Algiers:Algiers=Algier,DZ,36.75,3.06,f2ch
Africa/Casablanca:Casablanca,MA,33.57,-7.59,f2cp;Marrakesh=Marrakesch,MA,31.63,-7.98,f1sm;Rabat,MA,34.02,-6.84,f1cp
Africa/Dakar:Dakar,SN,14.72,-17.47,f1cp
Africa/Abidjan:Abidjan,CI,5.36,-4.01,h1cp
Africa/Accra:Accra,GH,5.6,-0.19,f1cp
Africa/Lagos:Lagos,NG,6.52,3.38,t3cp;Abuja,NG,9.08,7.4,f1sh
Africa/Douala:Douala,CM,4.05,9.77,f1rp
Africa/Kinshasa:Kinshasa,CD,-4.44,15.27,f2rp
Africa/Luanda:Luanda,AO,-8.84,13.23,h1cp
Africa/Khartoum:Khartoum=Khartum,SD,15.5,32.56,f2rp
Africa/Addis_Ababa:Addis Ababa=Addis Abeba,ET,9.03,38.74,f2sm
Africa/Nairobi:Nairobi,KE,-1.29,36.82,h2sh;Mombasa,KE,-4.04,39.67,f1cp
Africa/Kampala:Kampala,UG,0.35,32.58,f1sh
Africa/Kigali:Kigali,RW,-1.95,30.06,f1sh
Africa/Dar_es_Salaam:Dar es Salaam,TZ,-6.79,39.21,t1cp
Africa/Lusaka:Lusaka,ZM,-15.39,28.32,f1sp
Africa/Harare:Harare,ZW,-17.83,31.05,h1sp
Africa/Maputo:Maputo,MZ,-25.97,32.57,h1cp
Africa/Windhoek:Windhoek=Windhuk,NA,-22.56,17.07,o1sm
Africa/Johannesburg:Cape Town=Kapstadt,ZA,-33.92,18.42,h2cm;Johannesburg,ZA,-26.2,28.05,h2sp;Durban,ZA,-29.86,31.02,h1cp
Indian/Antananarivo:Antananarivo,MG,-18.88,47.51,s1sh
Indian/Mauritius:Port Louis,MU,-20.16,57.5,s1cm
Indian/Reunion:Saint-Denis,RE,-20.88,55.45,s1cm
`;

export const CITIES: readonly City[] = LIST.trim()
	.split("\n")
	.flatMap((line) => {
		const [zone, cities] = [line.slice(0, line.indexOf(":")), line.slice(line.indexOf(":") + 1)];
		return cities.split(";").map((city): City => {
			const [names, country, latitude, longitude, look] = city.split(",") as [
				string,
				string,
				string,
				string,
				string,
			];
			const [name, german] = names.split("=") as [string, string?];
			return {
				name,
				...(german === undefined ? {} : { german }),
				country,
				latitude: Number(latitude),
				longitude: Number(longitude),
				zone,
				build: BUILDS[look[0]!]!,
				size: Number(look[1]),
				shore: SHORES[look[2]!]!,
				behind: BEHIND[look[3]!]!,
			};
		});
	});

/** Browsers still give some zones the name they had before. */
const RENAMED: Readonly<Record<string, string>> = {
	"Asia/Calcutta": "Asia/Kolkata",
	"Asia/Katmandu": "Asia/Kathmandu",
	"Asia/Rangoon": "Asia/Yangon",
	"Asia/Saigon": "Asia/Ho_Chi_Minh",
	"Europe/Kiev": "Europe/Kyiv",
	"America/Buenos_Aires": "America/Argentina/Buenos_Aires",
	"America/Cordoba": "America/Argentina/Cordoba",
	"America/Mendoza": "America/Argentina/Mendoza",
	"America/Godthab": "America/Nuuk",
	"Atlantic/Faeroe": "Atlantic/Faroe",
	"Asia/Ulan_Bator": "Asia/Ulaanbaatar",
	"Asia/Macao": "Asia/Macau",
};

const VIENNA = CITIES[0]!;

export const zoneHere = (): string => new Intl.DateTimeFormat().resolvedOptions().timeZone;

/** The largest city of a time zone; of a zone without one, the nearest to where its clock says it is. */
export function cityOfZone(zone: string, now = Date.now()): City {
	const known = RENAMED[zone] ?? zone;
	const found = CITIES.find((city) => city.zone === known);
	if (found !== undefined) return found;
	const longitude = hoursAhead(zone, now) * 15;
	return CITIES.reduce((one, other) =>
		Math.abs(other.longitude - longitude) < Math.abs(one.longitude - longitude) ? other : one,
	);
}

/** The nearest one on the list, for how a place looks. */
export function cityNear(latitude: number, longitude: number): City {
	const far = (city: City) =>
		Math.hypot(
			city.latitude - latitude,
			(((city.longitude - longitude + 540) % 360) - 180) * Math.cos((latitude * Math.PI) / 180),
		);
	return CITIES.reduce((one, other) => (far(other) < far(one) ? other : one), VIENNA);
}

/** What a choice of a city is saved as. */
export const keyOf = ({ name, country }: City): string => `${name}, ${country}`;
export const cityOf = (key: string): City | undefined => CITIES.find((city) => keyOf(city) === key);

const plain = (text: string) =>
	text
		.normalize("NFD")
		.replace(/\p{M}/gu, "")
		.replace(/ø/gi, "o")
		.replace(/ł/gi, "l")
		.replace(/ß/g, "ss")
		.toLowerCase();

/** The cities whose name, in English or German, or whose country has `text` in it; those that begin with it first. */
export function citiesWith(text: string, countryOf: (code: string) => string): City[] {
	const asked = plain(text.trim());
	if (asked === "") return [...CITIES];
	const rank = (city: City) => {
		const names = [city.name, city.german ?? city.name].map(plain);
		if (names.some((name) => name.startsWith(asked))) return 0;
		if (names.some((name) => name.includes(asked))) return 1;
		return plain(countryOf(city.country)).startsWith(asked) ? 2 : 3;
	};
	return [0, 1, 2].flatMap((wanted) => CITIES.filter((city) => rank(city) === wanted));
}

/** By how many hours the clock of a zone is ahead of the world's. */
export function hoursAhead(zone: string, now: number): number {
	// Clocks change on a quarter of an hour.
	const quarter = Math.floor(now / 900_000);
	const kept = AHEAD.get(zone);
	if (kept?.quarter === quarter) return kept.hours;
	const hours = readAhead(zone, now);
	AHEAD.set(zone, { quarter, hours });
	return hours;
}

const AHEAD = new Map<string, { readonly quarter: number; readonly hours: number }>();

function readAhead(zone: string, now: number): number {
	const parts = new Intl.DateTimeFormat("en-US", {
		timeZone: zone,
		hourCycle: "h23",
		year: "numeric",
		month: "numeric",
		day: "numeric",
		hour: "numeric",
		minute: "numeric",
	}).formatToParts(now);
	const of = (type: string) => Number(parts.find((part) => part.type === type)?.value);
	const there = Date.UTC(of("year"), of("month") - 1, of("day"), of("hour"), of("minute"));
	return Math.round((there - Math.floor(now / 60_000) * 60_000) / 60_000) / 60;
}
