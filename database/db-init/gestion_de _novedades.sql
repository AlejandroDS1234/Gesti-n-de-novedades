--
-- PostgreSQL database dump
--

\restrict sUVyaPyBj5Yme2P55vqd9aBGksBg72V3aHV2NSCqexNJFmYpVIi5WdaA6Ru2u6x

-- Dumped from database version 18.7 (Debian 18.7-1.pgdg13+2)
-- Dumped by pg_dump version 18.1

-- Started on 2026-12-16 16:06:58

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 219 (class 1259 OID 16385)
-- Name: ambientes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ambientes (
    id_ambiente character varying(20) NOT NULL,
    id_sede integer NOT NULL,
    nombre_ambiente character varying NOT NULL
);
ALTER TABLE ONLY public.ambientes ALTER COLUMN id_ambiente SET (pg_attver=29128032);
ALTER TABLE ONLY public.ambientes ALTER COLUMN id_sede SET (pg_attver=29128032);
ALTER TABLE ONLY public.ambientes ALTER COLUMN nombre_ambiente SET (pg_attver=30247432);


ALTER TABLE public.ambientes OWNER TO postgres;

--
-- TOC entry 220 (class 1259 OID 16389)
-- Name: aprendices; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.aprendices (
    identi_user character varying(20) NOT NULL,
    id_ficha character varying(10) NOT NULL
);
ALTER TABLE ONLY public.aprendices ALTER COLUMN identi_user SET (pg_attver=29133600);
ALTER TABLE ONLY public.aprendices ALTER COLUMN id_ficha SET (pg_attver=29133600);


ALTER TABLE public.aprendices OWNER TO postgres;

--
-- TOC entry 221 (class 1259 OID 16394)
-- Name: areas; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.areas (
    id_area integer NOT NULL,
    nom_area character varying(100) NOT NULL
);
ALTER TABLE ONLY public.areas ALTER COLUMN id_area SET (pg_attver=29140032);
ALTER TABLE ONLY public.areas ALTER COLUMN nom_area SET (pg_attver=29140032);


ALTER TABLE public.areas OWNER TO postgres;

--
-- TOC entry 222 (class 1259 OID 16399)
-- Name: categoria_tipo_novedad; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.categoria_tipo_novedad (
    id_categoria integer NOT NULL,
    nombre_categoria character varying NOT NULL,
    id_tipo_novedad integer NOT NULL
);
ALTER TABLE ONLY public.categoria_tipo_novedad ALTER COLUMN id_categoria SET (pg_attver=29146408);
ALTER TABLE ONLY public.categoria_tipo_novedad ALTER COLUMN nombre_categoria SET (pg_attver=29146408);
ALTER TABLE ONLY public.categoria_tipo_novedad ALTER COLUMN id_tipo_novedad SET (pg_attver=29146408);


ALTER TABLE public.categoria_tipo_novedad OWNER TO postgres;

--
-- TOC entry 223 (class 1259 OID 16407)
-- Name: ciudades; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ciudades (
    id_ciudad character varying(5) NOT NULL,
    nombre_ciudad character varying(50) NOT NULL
);
ALTER TABLE ONLY public.ciudades ALTER COLUMN id_ciudad SET (pg_attver=29160488);
ALTER TABLE ONLY public.ciudades ALTER COLUMN nombre_ciudad SET (pg_attver=29160488);


ALTER TABLE public.ciudades OWNER TO postgres;

--
-- TOC entry 224 (class 1259 OID 16412)
-- Name: competencias; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.competencias (
    id_competencia character varying(10) CONSTRAINT competencia_id_competencia_not_null NOT NULL,
    nom_competencia character varying(500) CONSTRAINT competencia_nom_competencia_not_null NOT NULL
);
ALTER TABLE ONLY public.competencias ALTER COLUMN id_competencia SET (pg_attver=29166904);
ALTER TABLE ONLY public.competencias ALTER COLUMN nom_competencia SET (pg_attver=29166904);


ALTER TABLE public.competencias OWNER TO postgres;

--
-- TOC entry 225 (class 1259 OID 16419)
-- Name: coordinadores; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.coordinadores (
    identi_user character varying(20) NOT NULL,
    id_area integer NOT NULL
);
ALTER TABLE ONLY public.coordinadores ALTER COLUMN identi_user SET (pg_attver=29179776);
ALTER TABLE ONLY public.coordinadores ALTER COLUMN id_area SET (pg_attver=29179776);


ALTER TABLE public.coordinadores OWNER TO postgres;

--
-- TOC entry 226 (class 1259 OID 16424)
-- Name: fichas; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.fichas (
    id_ficha character varying(10) NOT NULL,
    nom_programa character varying(100) NOT NULL
);
ALTER TABLE ONLY public.fichas ALTER COLUMN id_ficha SET (pg_attver=29186168);
ALTER TABLE ONLY public.fichas ALTER COLUMN nom_programa SET (pg_attver=29186168);


ALTER TABLE public.fichas OWNER TO postgres;

--
-- TOC entry 227 (class 1259 OID 16429)
-- Name: instructores; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.instructores (
    identi_user character varying(20) NOT NULL,
    tipo_vinculacion character varying(30) NOT NULL,
    id_coordinador character varying,
    id_area integer
);
ALTER TABLE ONLY public.instructores ALTER COLUMN identi_user SET (pg_attver=29192576);
ALTER TABLE ONLY public.instructores ALTER COLUMN tipo_vinculacion SET (pg_attver=29192576);
ALTER TABLE ONLY public.instructores ALTER COLUMN id_coordinador SET (pg_attver=30386376);
ALTER TABLE ONLY public.instructores ALTER COLUMN id_area SET (pg_attver=30555824);


ALTER TABLE public.instructores OWNER TO postgres;

--
-- TOC entry 228 (class 1259 OID 16434)
-- Name: instructores_fichas; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.instructores_fichas (
    identi_user character varying(20) NOT NULL,
    id_ficha character varying(10) NOT NULL,
    id_competencia character varying(10) NOT NULL
);
ALTER TABLE ONLY public.instructores_fichas ALTER COLUMN identi_user SET (pg_attver=29199024);
ALTER TABLE ONLY public.instructores_fichas ALTER COLUMN id_ficha SET (pg_attver=29199024);
ALTER TABLE ONLY public.instructores_fichas ALTER COLUMN id_competencia SET (pg_attver=29199024);


ALTER TABLE public.instructores_fichas OWNER TO postgres;

--
-- TOC entry 229 (class 1259 OID 16440)
-- Name: novedades; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.novedades (
    id_novedad integer NOT NULL,
    id_tipo_novedad integer NOT NULL,
    usuarios character varying(30) NOT NULL,
    descripcion character varying(1000) NOT NULL,
    fecha_registro timestamp without time zone NOT NULL,
    id_estado boolean NOT NULL
);
ALTER TABLE ONLY public.novedades ALTER COLUMN id_novedad SET (pg_attver=29206640);
ALTER TABLE ONLY public.novedades ALTER COLUMN id_tipo_novedad SET (pg_attver=29206640);
ALTER TABLE ONLY public.novedades ALTER COLUMN usuarios SET (pg_attver=29206640);
ALTER TABLE ONLY public.novedades ALTER COLUMN descripcion SET (pg_attver=29206640);
ALTER TABLE ONLY public.novedades ALTER COLUMN fecha_registro SET (pg_attver=29206640);
ALTER TABLE ONLY public.novedades ALTER COLUMN id_estado SET (pg_attver=29206640);


ALTER TABLE public.novedades OWNER TO postgres;

--
-- TOC entry 230 (class 1259 OID 16451)
-- Name: roles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.roles (
    id_rol integer CONSTRAINT rol_id_rol_not_null NOT NULL,
    nombre_rol character varying(20) CONSTRAINT rol_nombre_rol_not_null NOT NULL
);
ALTER TABLE ONLY public.roles ALTER COLUMN id_rol SET (pg_attver=29224168);
ALTER TABLE ONLY public.roles ALTER COLUMN nombre_rol SET (pg_attver=29224168);


ALTER TABLE public.roles OWNER TO postgres;

--
-- TOC entry 231 (class 1259 OID 16456)
-- Name: sedes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sedes (
    id_sede integer NOT NULL,
    nombre_sede character varying(100) NOT NULL,
    direccion character varying(50) NOT NULL,
    id_ciudad character varying(5)
);
ALTER TABLE ONLY public.sedes ALTER COLUMN id_sede SET (pg_attver=29230512);
ALTER TABLE ONLY public.sedes ALTER COLUMN nombre_sede SET (pg_attver=29230512);
ALTER TABLE ONLY public.sedes ALTER COLUMN direccion SET (pg_attver=29230512);
ALTER TABLE ONLY public.sedes ALTER COLUMN id_ciudad SET (pg_attver=29230512);


ALTER TABLE public.sedes OWNER TO postgres;

--
-- TOC entry 232 (class 1259 OID 16462)
-- Name: tipo_novedad; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tipo_novedad (
    id_tipo_novedad integer NOT NULL,
    nom_novedad character varying(50) NOT NULL
);
ALTER TABLE ONLY public.tipo_novedad ALTER COLUMN id_tipo_novedad SET (pg_attver=29238384);
ALTER TABLE ONLY public.tipo_novedad ALTER COLUMN nom_novedad SET (pg_attver=29238384);


ALTER TABLE public.tipo_novedad OWNER TO postgres;

--
-- TOC entry 233 (class 1259 OID 16467)
-- Name: tipo_novedad_roles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tipo_novedad_roles (
    id_rol integer NOT NULL,
    id_tipo_novedad integer NOT NULL
);
ALTER TABLE ONLY public.tipo_novedad_roles ALTER COLUMN id_rol SET (pg_attver=29244800);
ALTER TABLE ONLY public.tipo_novedad_roles ALTER COLUMN id_tipo_novedad SET (pg_attver=29244800);


ALTER TABLE public.tipo_novedad_roles OWNER TO postgres;

--
-- TOC entry 234 (class 1259 OID 16472)
-- Name: usuarios; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.usuarios (
    identi_user character varying(20) NOT NULL,
    tipo_id_user character varying(20) NOT NULL,
    nombre1_user character varying(30) NOT NULL,
    nombre2_user character varying(30),
    apellido1_user character varying(30) NOT NULL,
    apellido2_user character varying(30),
    fecha_naci_user date NOT NULL,
    genero_user character varying(20) NOT NULL,
    correo_user character varying(200) NOT NULL,
    contrasena_user character varying(260) NOT NULL,
    estado_user boolean NOT NULL,
    id_rol integer
);
ALTER TABLE ONLY public.usuarios ALTER COLUMN identi_user SET (pg_attver=29254864);
ALTER TABLE ONLY public.usuarios ALTER COLUMN tipo_id_user SET (pg_attver=29254864);
ALTER TABLE ONLY public.usuarios ALTER COLUMN nombre1_user SET (pg_attver=29254864);
ALTER TABLE ONLY public.usuarios ALTER COLUMN nombre2_user SET (pg_attver=29254864);
ALTER TABLE ONLY public.usuarios ALTER COLUMN apellido1_user SET (pg_attver=29254864);
ALTER TABLE ONLY public.usuarios ALTER COLUMN apellido2_user SET (pg_attver=29254864);
ALTER TABLE ONLY public.usuarios ALTER COLUMN fecha_naci_user SET (pg_attver=29254864);
ALTER TABLE ONLY public.usuarios ALTER COLUMN genero_user SET (pg_attver=29254864);
ALTER TABLE ONLY public.usuarios ALTER COLUMN correo_user SET (pg_attver=29254864);
ALTER TABLE ONLY public.usuarios ALTER COLUMN contrasena_user SET (pg_attver=29254864);
ALTER TABLE ONLY public.usuarios ALTER COLUMN estado_user SET (pg_attver=29254864);
ALTER TABLE ONLY public.usuarios ALTER COLUMN id_rol SET (pg_attver=29254864);


ALTER TABLE public.usuarios OWNER TO postgres;

--
-- TOC entry 3543 (class 0 OID 16385)
-- Dependencies: 219
-- Data for Name: ambientes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.ambientes (id_ambiente, id_sede, nombre_ambiente) FROM stdin;
1	1	Ambiente 1
\.


--
-- TOC entry 3544 (class 0 OID 16389)
-- Dependencies: 220
-- Data for Name: aprendices; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.aprendices (identi_user, id_ficha) FROM stdin;
1114004410	3219121
52345678	3219121
66789123	3219121
79123456	3219121
80234567	3219121
1002003005	3147823
1002003002	3147823
25678907	3147823
27123456	3147823
94321678	3147823
999900004	3219121
999900005	3219121
999900006	3219121
999900014	3219121
999900015	3219121
999900016	3219121
\.


--
-- TOC entry 3545 (class 0 OID 16394)
-- Dependencies: 221
-- Data for Name: areas; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.areas (id_area, nom_area) FROM stdin;
1	Bilingüismo
2	Tecnología 
\.


--
-- TOC entry 3546 (class 0 OID 16399)
-- Dependencies: 222
-- Data for Name: categoria_tipo_novedad; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.categoria_tipo_novedad (id_categoria, nombre_categoria, id_tipo_novedad) FROM stdin;
1	Acceso	2
2	Climatización	2
3	Mobiliario	2
4	Equipos	2
5	Eléctrico	2
6	Aseo	2
7	Cambio de ambiente	3
8	Cambio de horario	3
9	Adelanto de formación	3
10	Reprogramación o reposición de sesión	3
11	Cancelación de sesión	3
12	Cambio de modalidad	3
13	Formación fuera del centro	3
14	Inasistencia	4
15	Llegada tarde o salida anticipada	4
16	Atención parcial de la jornada	4
17	Incapacidad médica	4
18	Permiso o licencia	4
19	Comisión o capacitación institucional	4
20	Calamidad doméstica o fuerza mayor	4
21	Solicitud de reemplazo	5
22	Reemplazo acordado con otro instructor	5
23	Intercambio de sesiones entre instructores	5
24	Inasistencia masiva o grupal de aprendices	6
25	Situación disciplinaria o de convivencia	6
26	Accidente o emergencia en formación	6
27	Falta de materiales o insumos	7
28	Falla de plataforma o conectividad	7
29	Inasistencia	1
30	Llegada tarde o salida anticipada	1
31	Otro	2
\.


--
-- TOC entry 3547 (class 0 OID 16407)
-- Dependencies: 223
-- Data for Name: ciudades; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.ciudades (id_ciudad, nombre_ciudad) FROM stdin;
76520	Palmira
\.


--
-- TOC entry 3548 (class 0 OID 16412)
-- Dependencies: 224
-- Data for Name: competencias; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.competencias (id_competencia, nom_competencia) FROM stdin;
240201526	Interactuar en el contexto productivo y social de acuerdo con principios éticos para la construcción de una cultura de paz
240201524	Desarrollar procesos de comunicación eficaces y efectivos, teniendo en cuenta situaciones de orden social, personal y productivo
230101507	Generar hábitos saludables de vida mediante la aplicación de programas de actividad física en los contextos productivos y sociales
\.


--
-- TOC entry 3549 (class 0 OID 16419)
-- Dependencies: 225
-- Data for Name: coordinadores; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.coordinadores (identi_user, id_area) FROM stdin;
29098761	1
1114545747	2
\.


--
-- TOC entry 3550 (class 0 OID 16424)
-- Dependencies: 226
-- Data for Name: fichas; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.fichas (id_ficha, nom_programa) FROM stdin;
3219121	Análisis y Desarrollo de Software
3147823	Gestión de Recursos Humanos
\.


--
-- TOC entry 3551 (class 0 OID 16429)
-- Dependencies: 227
-- Data for Name: instructores; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.instructores (identi_user, tipo_vinculacion, id_coordinador, id_area) FROM stdin;
1002003001	Planta	1114545747	2
1002003004	Planta	29098761	1
\.


--
-- TOC entry 3552 (class 0 OID 16434)
-- Dependencies: 228
-- Data for Name: instructores_fichas; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.instructores_fichas (identi_user, id_ficha, id_competencia) FROM stdin;
1002003001	3219121	240201524
1002003001	3147823	240201524
1002003004	3219121	240201524
\.


--
-- TOC entry 3553 (class 0 OID 16440)
-- Dependencies: 229
-- Data for Name: novedades; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.novedades (id_novedad, id_tipo_novedad, usuarios, descripcion, fecha_registro, id_estado) FROM stdin;
\.


--
-- TOC entry 3554 (class 0 OID 16451)
-- Dependencies: 230
-- Data for Name: roles; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.roles (id_rol, nombre_rol) FROM stdin;
1	Aprendiz
2	Instructor
3	Coordinador
4	Administrador
\.


--
-- TOC entry 3555 (class 0 OID 16456)
-- Dependencies: 231
-- Data for Name: sedes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.sedes (id_sede, nombre_sede, direccion, id_ciudad) FROM stdin;
1	Centro de Biotecnología Industrial	Calle 40 #30-44	76520
2	SENA Sede Industrial	Carrera 33A #15-33	76520
\.


--
-- TOC entry 3556 (class 0 OID 16462)
-- Dependencies: 232
-- Data for Name: tipo_novedad; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.tipo_novedad (id_tipo_novedad, nom_novedad) FROM stdin;
1	Personal
2	Ambiente
3	Programación de la formación
4	Ausencia o disponibilidad del instructor
5	Reemplazos
6	Situaciones con el grupo
7	Recursos para la formación
8	Otro
\.


--
-- TOC entry 3557 (class 0 OID 16467)
-- Dependencies: 233
-- Data for Name: tipo_novedad_roles; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.tipo_novedad_roles (id_rol, id_tipo_novedad) FROM stdin;
1	1
1	2
2	1
2	2
2	3
2	4
2	5
2	6
2	7
1	8
2	8
\.


--
-- TOC entry 3558 (class 0 OID 16472)
-- Dependencies: 234
-- Data for Name: usuarios; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.usuarios (identi_user, tipo_id_user, nombre1_user, nombre2_user, apellido1_user, apellido2_user, fecha_naci_user, genero_user, correo_user, contrasena_user, estado_user, id_rol) FROM stdin;
29098761	CC	Miosotis		Cárdenas		1972-06-03	Femenino	Miosotis.Cardenas@sena.edu.co	CoordinadoraIngles001	t	3
1002003005	CC	Andrés	Felipe	Vargas	Díaz	2005-04-26	Masculino	andres.vargas005@soy.sena.edu.co	Sena005	t	1
1002003001	TI	Laura	Isabel	Ramirez		2009-10-21	Femenino	laura.ramirez@sena.edu.co	scrypt:32768:8:1$En20hZs1YpYwLeXN$5b405e44f2b369bdd304c7faadd667eea248bf8ca44a199a76f02f9b35919b30d26dd8c794c2ef36fe4003ccc021588f8010b076f23083fdf7f9c2e0c65b94ee	t	2
1002003003	TI	Valentina	Sofía	López	Martínez	2008-02-09	Femenino	valentina.lopez003@soy.sena.edu.co	scrypt:32768:8:1$CTaq2yDIMwv0A5Ew$9425196b4462e12d410d18eb3523e0489bf31e656892eb6705bdaa86641aac4bd1ebb8be30c8e953e1a75eb152b91fcf4d2122ce4b2fc516b92be8c5e3b82b06	t	4
25678907	CC	Miguel	Camilo	López	Galán	1998-10-09	Masculino	miguel.López@sena.edu.co	Coordinador123	t	1
27123456	CC	Carlos	Andrés	Romero	Gómez	1985-06-20	Masculino	carlos.moreno@sena.edu.co	Instructor123	t	1
52345678	CC	Diana	Marcela	Torres	Ruiz	1982-09-12	Femenino	diana.torres002@sena.edu.co	Sena2	t	1
66789123	CC	Natalia		Castro	Méndez	1988-12-01	Femenino	natalia.castro004@sena.edu.co	Sena4	t	1
79123456	CC	Carlos	Andrés	Moreno	Gómez	1985-06-20	Masculino	carlos.moreno001@sena.edu.co	Sena1	t	1
80234567	CC	Felipe	Eduardo	Rojas		1990-07-15	Masculino	felipe.rojas005@sena.edu.co	Sena12345	t	1
94321678	CC	Jorge	Alberto	Ramírez	Pérez	1979-03-08	Masculino	jorge.ramirez003@sena.edu.co	Sena03	t	1
999900004	CC	Roberto	María	Torres	Prueba	2003-04-15	Femenino	rober.prueba1@example.invalid	scrypt:32768:8:1$XlfbLEY8OyMgh6eZ$873febb33e05704d56f905402fc97d9b0a74248cf9665003543952eefd26a15ee558a45408218dec7e7594b34437376559b5cc01ed8038b70def8b2a0962f69f	t	1
999900005	CC	Mauricio	Andrés	Gómez	Prueba	2002-09-22	Masculino	mau.prueba2@example.invalid	scrypt:32768:8:1$QRzFSFfzvjnN3XVa$9e89676419d85d4deb6e8334af090f6fb80effd456f36a01332c440d128d8b9148c5126443721bc80804c938395d54c2db2adf913b47916e1d11aaffb746cfc7	t	1
999900006	TI	Jose	Isabel	Ríos	Prueba	2005-01-08	Femenino	jose.prueba3@example.invalid	scrypt:32768:8:1$KK4F9FCovSdBsMAp$ff62e3381d23e905853f2ce136674fcf74988cbdb1937e94131ecccc07e6932f97b563e145ba9f280b0244a82fc3d991a55c859c689bd0a357cc9e33068abb2b	t	1
999900014	CC	Roberto	María	Torres	Prueba	2003-04-15	Femenino	rober.prueba1@example.invalid	scrypt:32768:8:1$eNNAXDaFunVlBBug$909953eccf49420218894c35594c03f9d3fdf823801610ea8800f3af1a2f7bb794f22f5b2f826181cdc0f601f9a628f9308d7642733be1630f5a0c9739383923	t	1
999900015	CC	Mauricio	Andrés	Gómez	Prueba	2002-09-22	Masculino	mau.prueba2@example.invalid	scrypt:32768:8:1$4ODC1LSKr2xQaMw2$b89b43d7c9872523b30f8c3e2a25d2a79d219f8f3fb2d942753cd86342514a4821629a05a85fe5eb5b2864f7e0b423543df94fe2e1bc688ccdf6cc9a73ec3f99	t	1
999900016	TI	Jose	Isabel	Ríos	Prueba	2005-01-08	Femenino	jose.prueba3@example.invalid	scrypt:32768:8:1$CMWQG5jTkeQg6ubc$b4507ff7f7fe01fac4bb148567de226c2c808cc4448e69464246e1889f02f796f32e0f7620c057d9fed490ade0715674170bada0cb740aaf15aa948e34bf8662	t	1
1114545747	TI	Alejandro		Ducuara	Satizabal	2010-06-10	Masculino	ducuarasatizabalalejandro@gmail.com	scrypt:32768:8:1$NBujyYRrjvLJ58Ru$69391cdc1af1a19d03a443515b5d0f0d35eeff9f3046e812a8bb6fef2ccba00d7edea4b947a73a0d09a35a026cba420548e0695c9a625c4b8a869525a7f2bcbd	t	3
1002003002	TI	Juan	David	Gómez	Castro	2007-11-22	Masculino	juan.gomez002@soy.sena.edu.co	scrypt:32768:8:1$H7naxz0wxK4KADcO$4243a7ef0df0157e27ddf3778a9d013598099dd6f3316284bb25c2121d0ae625adb310e5661c58dae13caed1a6ec280dffa8074a2d1131de0c8501f6d559c5a0	t	1
1114004410	TI	María	Angélica	Benavides	Cabezas	2010-03-29	Femenino	benavidescabezas.angelica@gmail.com	Sena123	t	1
1002003004	TI	Samuel		Moreno	Rojas	2007-08-17	Masculino	samuel.moreno004@soy.sena.edu.co	scrypt:32768:8:1$oZ7nLBGDQa9ZeArL$d63c463ea25323f09158065581a7bce2e8e310bb730f615a45f2a61ec6b35f722f769b38797f2f73ebb81be05443515ccdc0538a44e03b43e7dad381168a1ebc	t	2
\.


--
-- TOC entry 3349 (class 2606 OID 16487)
-- Name: ambientes ambientes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ambientes
    ADD CONSTRAINT ambientes_pkey PRIMARY KEY (id_ambiente);


--
-- TOC entry 3353 (class 2606 OID 16489)
-- Name: areas areas_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.areas
    ADD CONSTRAINT areas_pkey PRIMARY KEY (id_area);


--
-- TOC entry 3355 (class 2606 OID 16491)
-- Name: categoria_tipo_novedad categoria_tipo_novedad_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.categoria_tipo_novedad
    ADD CONSTRAINT categoria_tipo_novedad_pkey PRIMARY KEY (id_categoria);


--
-- TOC entry 3357 (class 2606 OID 16493)
-- Name: ciudades ciudades_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ciudades
    ADD CONSTRAINT ciudades_pkey PRIMARY KEY (id_ciudad);


--
-- TOC entry 3359 (class 2606 OID 16495)
-- Name: competencias competencia_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.competencias
    ADD CONSTRAINT competencia_pkey PRIMARY KEY (id_competencia);


--
-- TOC entry 3363 (class 2606 OID 16497)
-- Name: fichas fichas_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.fichas
    ADD CONSTRAINT fichas_pkey PRIMARY KEY (id_ficha);


--
-- TOC entry 3369 (class 2606 OID 16499)
-- Name: novedades novedades_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.novedades
    ADD CONSTRAINT novedades_pkey PRIMARY KEY (id_novedad);


--
-- TOC entry 3351 (class 2606 OID 16501)
-- Name: aprendices pk_aprendices; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.aprendices
    ADD CONSTRAINT pk_aprendices PRIMARY KEY (identi_user);


--
-- TOC entry 3361 (class 2606 OID 16503)
-- Name: coordinadores pk_coordinadores; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.coordinadores
    ADD CONSTRAINT pk_coordinadores PRIMARY KEY (identi_user);


--
-- TOC entry 3365 (class 2606 OID 16505)
-- Name: instructores pk_instructores; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.instructores
    ADD CONSTRAINT pk_instructores PRIMARY KEY (identi_user);


--
-- TOC entry 3367 (class 2606 OID 16507)
-- Name: instructores_fichas pk_instructores_fichas; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.instructores_fichas
    ADD CONSTRAINT pk_instructores_fichas PRIMARY KEY (identi_user, id_ficha, id_competencia);


--
-- TOC entry 3371 (class 2606 OID 16509)
-- Name: roles rol_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT rol_pkey PRIMARY KEY (id_rol);


--
-- TOC entry 3373 (class 2606 OID 16511)
-- Name: sedes sedes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sedes
    ADD CONSTRAINT sedes_pkey PRIMARY KEY (id_sede);


--
-- TOC entry 3375 (class 2606 OID 16513)
-- Name: tipo_novedad tipo_novedad_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tipo_novedad
    ADD CONSTRAINT tipo_novedad_pkey PRIMARY KEY (id_tipo_novedad);


--
-- TOC entry 3377 (class 2606 OID 16515)
-- Name: usuarios usuarios_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_pkey PRIMARY KEY (identi_user);


--
-- TOC entry 3378 (class 2606 OID 16516)
-- Name: ambientes ambientes_id_sede_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ambientes
    ADD CONSTRAINT ambientes_id_sede_fkey FOREIGN KEY (id_sede) REFERENCES public.sedes(id_sede);


--
-- TOC entry 3379 (class 2606 OID 16521)
-- Name: aprendices fk_aprendices_fichas; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.aprendices
    ADD CONSTRAINT fk_aprendices_fichas FOREIGN KEY (id_ficha) REFERENCES public.fichas(id_ficha);


--
-- TOC entry 3380 (class 2606 OID 16526)
-- Name: aprendices fk_aprendices_usuarios; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.aprendices
    ADD CONSTRAINT fk_aprendices_usuarios FOREIGN KEY (identi_user) REFERENCES public.usuarios(identi_user);


--
-- TOC entry 3382 (class 2606 OID 16531)
-- Name: coordinadores fk_coordinadores_areas; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.coordinadores
    ADD CONSTRAINT fk_coordinadores_areas FOREIGN KEY (id_area) REFERENCES public.areas(id_area);


--
-- TOC entry 3383 (class 2606 OID 16536)
-- Name: coordinadores fk_coordinadores_usuarios; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.coordinadores
    ADD CONSTRAINT fk_coordinadores_usuarios FOREIGN KEY (identi_user) REFERENCES public.usuarios(identi_user);


--
-- TOC entry 3387 (class 2606 OID 16541)
-- Name: instructores_fichas fk_id_competencias; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.instructores_fichas
    ADD CONSTRAINT fk_id_competencias FOREIGN KEY (id_competencia) REFERENCES public.competencias(id_competencia);


--
-- TOC entry 3388 (class 2606 OID 16546)
-- Name: instructores_fichas fk_id_fichas; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.instructores_fichas
    ADD CONSTRAINT fk_id_fichas FOREIGN KEY (id_ficha) REFERENCES public.fichas(id_ficha);


--
-- TOC entry 3389 (class 2606 OID 16551)
-- Name: instructores_fichas fk_id_instructores; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.instructores_fichas
    ADD CONSTRAINT fk_id_instructores FOREIGN KEY (identi_user) REFERENCES public.instructores(identi_user);


--
-- TOC entry 3384 (class 2606 OID 24798)
-- Name: instructores fk_instructores_areas; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.instructores
    ADD CONSTRAINT fk_instructores_areas FOREIGN KEY (id_area) REFERENCES public.areas(id_area) NOT VALID;


--
-- TOC entry 3385 (class 2606 OID 24803)
-- Name: instructores fk_instructores_coordinadores; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.instructores
    ADD CONSTRAINT fk_instructores_coordinadores FOREIGN KEY (id_coordinador) REFERENCES public.coordinadores(identi_user) NOT VALID;


--
-- TOC entry 3386 (class 2606 OID 16556)
-- Name: instructores fk_instructores_usuarios; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.instructores
    ADD CONSTRAINT fk_instructores_usuarios FOREIGN KEY (identi_user) REFERENCES public.usuarios(identi_user);


--
-- TOC entry 3390 (class 2606 OID 16561)
-- Name: novedades fk_novedades_tipo; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.novedades
    ADD CONSTRAINT fk_novedades_tipo FOREIGN KEY (id_tipo_novedad) REFERENCES public.tipo_novedad(id_tipo_novedad);


--
-- TOC entry 3391 (class 2606 OID 16566)
-- Name: novedades fk_novedades_usuarios; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.novedades
    ADD CONSTRAINT fk_novedades_usuarios FOREIGN KEY (usuarios) REFERENCES public.usuarios(identi_user);


--
-- TOC entry 3393 (class 2606 OID 16571)
-- Name: tipo_novedad_roles id_rol; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tipo_novedad_roles
    ADD CONSTRAINT id_rol FOREIGN KEY (id_rol) REFERENCES public.roles(id_rol);


--
-- TOC entry 3381 (class 2606 OID 16576)
-- Name: categoria_tipo_novedad id_tipo_novedad; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.categoria_tipo_novedad
    ADD CONSTRAINT id_tipo_novedad FOREIGN KEY (id_tipo_novedad) REFERENCES public.tipo_novedad(id_tipo_novedad) NOT VALID;


--
-- TOC entry 3394 (class 2606 OID 16581)
-- Name: tipo_novedad_roles id_tipo_novedad; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tipo_novedad_roles
    ADD CONSTRAINT id_tipo_novedad FOREIGN KEY (id_tipo_novedad) REFERENCES public.tipo_novedad(id_tipo_novedad);


--
-- TOC entry 3392 (class 2606 OID 16586)
-- Name: sedes sedes_id_ciudad_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sedes
    ADD CONSTRAINT sedes_id_ciudad_fkey FOREIGN KEY (id_ciudad) REFERENCES public.ciudades(id_ciudad);


--
-- TOC entry 3395 (class 2606 OID 16591)
-- Name: usuarios usuarios_id_rol_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_id_rol_fkey FOREIGN KEY (id_rol) REFERENCES public.roles(id_rol);


-- Completed on 2026-12-16 16:06:59

--
-- PostgreSQL database dump complete
--

\unrestrict sUVyaPyBj5Yme2P55vqd9aBGksBg72V3aHV2NSCqexNJFmYpVIi5WdaA6Ru2u6x

