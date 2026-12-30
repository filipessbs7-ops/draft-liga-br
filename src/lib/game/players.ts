import { CLUBS } from "./teams";
import type { Division, Player, PlayerAttributes, Pos } from "./types";

// =========================================================================
// BASE DE JOGADORES ATUALIZADA
// Formato: "Nome:ovr:idade:fin:pas:dri:def:phy;..."
// Posições com prefixos: "G|", "D|", "M|", "F|"
// =========================================================================
const RAW: Record<string, string> = {
  pal:
    "G|Weverton:84:38:25:70:40:84:82;Marcelo Lomba:76:39:20:65:35:76:74;Mateus:72:24:20:60:35:72:70" +
    ";D|Gustavo Gómez:85:33:45:68:60:88:87;Murilo:82:29:40:65:58:84:83;Agustín Giay:78:22:50:74:77:76:78;Mayke:77:33:55:76:75:75:74;Vanderlan:76:23:50:73:78:74:75;Caio Paulista:75:28:60:70:77:71:76;Marcos Rocha:75:37:45:78:68:74:71;Bruno Fuchs:75:27:40:68:55:77:76" +
    ";M|Raphael Veiga:84:30:86:85:82:62:75;Aníbal Moreno:82:27:60:80:75:84:83;Richard Ríos:81:26:72:81:84:78:82;Felipe Anderson:81:33:78:83:83:60:72;Maurício:80:25:78:81:80:60:74;Zé Rafael:78:32:68:78:74:79:80;Fabinho:75:24:55:74:70:78:77;Gabriel Menino:75:25:72:76:75:72:76" +
    ";F|Flaco López:82:25:84:72:74:45:82;Dudu:81:34:77:81:84:40:68;Paulinho:80:25:81:74:81:42:75;Facundo Torres:79:26:79:78:81:45:72;Lázaro:76:24:76:74:78:42:70;Rony:76:31:74:68:75:52:84;Luighi:72:19:73:65:75:35:70",

  fla:
    "G|Agustín Rossi:82:30:25:72:45:83:81;Matheus Cunha:76:25:20:68:40:76:75;Dyogo Alves:70:22:20:60:35:70:68" +
    ";D|Léo Ortiz:82:30:45:75:62:84:81;Léo Pereira:81:30:48:72:58:82:82;Alex Sandro:80:35:50:78:72:80:76;Danilo:79:34:45:75:68:80:78;Ayrton Lucas:78:29:60:74:80:74:79;Guillermo Varela:77:33:48:74:72:76:76;Wesley:77:22:45:72:82:74:77;Cleiton:73:23:35:60:50:75:75" +
    ";M|Arrascaeta:86:31:84:88:86:55:70;Gerson:85:29:78:85:86:79:84;Nicolás De La Cruz:83:29:78:84:82:76:80;Carlos Alcaraz:79:23:76:80:79:72:78;Erick Pulgar:79:32:65:82:70:80:81;Allan:77:29:60:78:74:78:78;Evertton Araújo:76:23:58:76:72:78:77;Matheus Gonçalves:75:21:72:77:82:48:65" +
    ";F|Pedro:85:29:88:74:76:45:84;Bruno Henrique:81:35:80:72:82:50:80;Gonzalo Plata:80:25:78:77:84:45:75;Luiz Araújo:79:29:78:76:82:45:74;Michael:78:30:75:73:85:40:65;Cebolinha:78:30:76:75:81:42:68;Juninho:75:24:75:68:76:40:74",

  sccp:
    "G|Hugo Souza:82:27:25:70:42:84:83;Matheus Donelli:74:24:20:64:38:74:72;Felipe Longo:70:21:20:60:35:70:68" +
    ";D|André Ramalho:79:34:45:72:58:80:79;Gustavo Henrique:78:33:38:62:50:80:84;Félix Torres:77:29:40:65:55:79:80;Matheuzinho:76:25:52:74:78:74:75;Fagner:75:37:48:76:70:74:72;Matheus Bidu:75:27:52:72:76:73:74;Cacá:75:27:40:64:52:76:78;Hugo:73:28:45:68:70:74:74" +
    ";M|Rodrigo Garro:85:28:82:87:84:65:76;André Carrillo:80:34:74:81:82:68:78;José Martínez:77:31:55:76:72:80:82;Raniele:76:29:58:74:70:79:82;Breno Bidon:76:21:68:79:79:68:70;Alex Santana:75:31:70:75:72:74:78;Charles:74:29:62:74:70:76:77;Maycon:74:29:68:76:72:72:74" +
    ";F|Memphis Depay:85:32:86:84:85:45:80;Yuri Alberto:83:25:84:72:82:48:82;Talles Magno:78:24:76:76:82:42:72;Ángel Romero:77:33:76:74:75:55:76;Héctor Hernández:74:30:76:68:70:40:75;Giovane:73:22:73:68:76:40:70;Pedro Henrique:73:35:72:70:74:45:70",

  sao:
    "G|Rafael:81:36:25:70:40:82:80;Jandrei:73:33:20:64:35:74:72;Young:70:24:20:60:35:70:68" +
    ";D|Arboleda:81:34:42:64:55:83:83;Alan Franco:78:29:42:68:58:80:79;Igor Vinícius:76:29:55:74:78:73:76;Welington:76:25:52:73:80:74:75;Rafinha:75:40:45:78:66:74:68;Sabino:75:29:40:65:52:76:78;Ferraresi:74:27:38:64:54:76:76;Patryck:72:23:48:68:74:71:72" +
    ";M|Lucas Moura:83:33:82:81:85:55:76;Oscar:81:34:80:85:81:55:68;Pablo Maia:78:24:62:78:72:80:81;Alisson:77:32:70:78:76:74:78;Luiz Gustavo:76:38:62:76:68:78:76;Marcos Antônio:76:26:65:80:78:72:72;Bobadilla:75:24:68:76:74:74:76;Rodriguinho:74:22:70:76:76:60:68" +
    ";F|Calleri:82:32:85:70:72:48:85;Luciano:80:33:82:78:78:52:75;Ferreirinha:79:28:76:75:84:40:68;André Silva:78:29:79:70:74:42:78;William Gomes:74:20:74:68:79:38:68;Erick:73:28:72:70:76:40:70;Ryan Francisco:71:19:73:62:74:35:68",

  cru:
    "G|Cássio:81:38:25:70:42:82:84;Léo Aragão:72:24:20:62:35:72:70;Otávio:70:21:20:60:35:70:68" +
    ";D|Fabrício Bruno:78:30:38:64:55:80:83;William:77:30:58:76:78:74:76;Lucas Villalba:76:31:45:70:60:78:78;Marlon:76:28:55:74:76:75:76;Zé Ivaldo:75:29:42:64:52:77:80;Jonathan Jesus:74:22:38:62:52:76:76;Kaiki Bruno:74:23:50:70:77:72:74;Weverton:72:23:35:60:50:73:74" +
    ";M|Matheus Pereira:84:29:82:87:86:58:74;Matheus Henrique:80:28:72:82:80:78:78;Walace:76:30:60:76:68:78:81;Lucas Romero:76:31:58:75:70:79:82;Lucas Silva:75:33:68:78:70:74:76;Japa:73:22:64:74:74:70:70;Ramiro:73:32:66:72:70:72:76;Vitinho:72:22:68:74:75:55:68" +
    ";F|Gabriel Barbosa:82:29:85:76:79:45:76;Kaio Jorge:81:24:82:74:80:45:78;Lautaro Díaz:76:27:77:72:78:42:74;Arthur Gomes:75:27:74:72:80:40:70;Barreal:75:25:75:75:78:55:72;Dinenno:75:31:78:65:68:40:80;Kenji:71:19:72:65:75:35:68",

  bot:
    "G|John Victor:83:29:25:70:45:84:83;Gatito Fernández:75:37:20:65:38:75:74;Raul:72:28:20:62:35:72:70" +
    ";D|Alex Telles:80:33:60:80:74:78:75;Alexander Barboza:78:30:42:66:54:80:84;Bastos:78:34:40:64:52:80:82;Mateo Ponte:76:23:52:73:77:74:76;Vitinho:75:26:55:74:78:73:74;Cuiabano:75:23:62:72:79:72:78;David Ricardo:73:23:38:62:50:75:76;Lucas Halter:73:25:38:62:50:75:76" +
    ";M|Savarino:81:29:80:82:83:52:72;Marlon Freitas:80:30:70:82:78:78:80;Gregore:79:31:58:76:72:82:84;Danilo Barbosa:77:30:65:78:74:77:80;Eduardo:77:36:78:78:76:62:72;Allan Marques:76:34:60:78:72:77:76;Tchê Tchê:75:33:68:78:75:72:72;Kauan:72:21:66:74:75:58:68" +
    ";F|Igor Jesus:83:24:84:72:81:48:84;Júnior Santos:79:31:78:73:82:52:84;Artur:78:27:78:77:82:45:72;Matheus Martins:76:22:76:74:80:40:70;Tiquinho Soares:77:34:80:74:72:45:80;Jeffinho:75:26:73:70:83:38:65;Yarlen:71:19:72:65:76:35:66",

  int:
    "G|Sergio Rochet:83:32:25:72:45:84:82;Anthoni:73:24:20:64:38:73:72;Kauan:70:22:20:60:35:70:68" +
    ";D|Vitão:80:26:42:68:60:82:80;Gabriel Mercado:76:38:40:62:50:78:80;Braian Aguirre:76:25:52:73:78:74:76;Renê:75:33:50:74:72:74:73;Rogel:74:28:38:60:50:76:79;Juninho:74:30:38:62:52:75:76;Nathan:73:24:50:70:75:71:72;Bernabei:75:25:55:72:80:73:74" +
    ";M|Alan Patrick:85:34:84:88:84:58:70;Bruno Henrique:77:35:72:78:75:74:76;Thiago Maia:76:28:62:78:72:78:79;Fernando:76:38:60:76:68:79:79;Bruno Tabata:75:28:75:78:78:55:70;Gustavo Prado:74:21:70:75:76:60:70;Rômulo:74:25:58:74:70:76:78;Hyoran:73:32:72:76:74:55:68" +
    ";F|Rafael Borré:81:30:82:76:80:52:78;Enner Valencia:80:36:82:72:79:45:78;Wanderson:78:31:76:74:82:45:72;Wesley:79:26:78:74:83:45:76;Lucca:73:22:74:66:74:40:74;Ricardo Mathias:72:19:74:62:73:38:75;Gustavo Maia:71:24:71:68:74:38:66",

  bah:
    "G|Marcos Felipe:80:29:25:70:42:81:80;Danilo Fernandes:74:37:20:64:35:74:73;Ronaldo:70:28:20:60:35:70:68" +
    ";D|Santiago Arias:77:33:55:76:75:75:74;Gabriel Xavier:76:24:38:65:56:78:80;Kanu:75:28:38:62:52:77:80;Gilberto:75:32:55:74:74:74:74;Iago Borduchi:75:28:54:73:77:74:75;Rezende:74:31:48:70:62:76:78;David Duarte:73:30:35:60:50:75:78;Cicinho:72:37:48:72:68:71:70" +
    ";M|Everton Ribeiro:83:36:78:87:84:55:66;Cauly:82:30:80:84:84:55:72;Jean Lucas:78:27:72:80:78:75:78;Caio Alexandre:78:26:68:80:76:76:76;Rodrigo Nestor:76:25:70:78:76:68:72;Thaciano:78:30:76:76:76:72:80;Acevedo:74:26:55:74:70:76:78;Yago Felipe:73:30:68:74:72:70:74" +
    ";F|Luciano Rodríguez:80:22:82:75:81:45:76;Willian José:78:34:81:72:68:40:78;Biel:77:24:76:74:82:42:68;Ademir:76:30:74:72:83:40:68;Everaldo:75:34:76:68:70:45:78;Tiago:73:21:73:66:75:38:70;Kayky:75:22:74:73:80:40:66",

  cam:
    "G|Everson:83:35:25:70:42:84:83;Matheus Mendes:73:26:20:64:38:73:72;Gabriel Átila:69:22:20:60:35:69:67" +
    ";D|Guilherme Arana:80:28:65:80:79:77:78;Júnior Alonso:78:32:45:68:58:80:80;Lyanco:77:29:40:65:56:79:82;Renzo Saravia:76:32:50:73:74:76:76;Bruno Fuchs:75:26:40:68:55:77:76;Rômulo:74:22:38:62:52:76:77;Mariano:73:39:48:74:68:72:70;Rubens:75:24:60:74:76:74:76" +
    ";M|Gustavo Scarpa:82:31:82:85:81:60:72;Matías Zaracho:79:27:75:80:80:72:76;Otávio:78:31:60:78:72:80:82;Fausto Vera:76:25:68:78:74:76:78;Bernard:76:33:74:78:80:50:66;Igor Gomes:75:26:70:76:76:66:72;Alan Franco:76:27:66:77:75:76:77;Paulo Vitor:72:21:55:72:70:74:72" +
    ";F|Hulk:85:39:88:82:82:50:88;Paulinho:82:25:83:76:83:45:76;Deyverson:77:34:78:68:72:50:82;Eduardo Vargas:75:36:76:74:75:45:72;Cadu:73:21:74:65:75:38:72;Alisson:74:19:73:70:78:38:68;Palacios:73:22:73:68:76:40:70",

  vas:
    "G|Léo Jardim:81:30:25:70:42:83:82;Keiller:73:29:20:64:38:73:72;Phillipe Gabriel:70:20:20:60:35:70:68" +
    ";D|Lucas Piton:78:25:58:78:78:75:76;João Victor:77:27:42:68:60:79:80;Puma Rodríguez:75:28:58:74:76:72:77;Paulo Henrique:75:29:52:72:79:74:76;Maicon:74:37:38:60:48:76:80;Léo Pelé:74:29:40:65:55:76:76;Robert Renan:75:22:42:70:62:77:76;Leandrinho:73:20:50:70:76:71:72" +
    ";M|Philippe Coutinho:83:33:84:86:84:55:68;Dimitri Payet:80:38:80:86:80:48:65;Hugo Moura:77:27:60:76:72:79:82;Mateus Carvalho:76:21:62:76:74:78:78;Jair:75:31:65:76:72:76:76;Paulinho:75:28:68:76:75:72:75;Sforza:74:23:60:76:72:75:74;Maxime Dominguez:74:29:72:76:76:55:70" +
    ";F|Pablo Vegetti:84:37:87:68:68:48:86;Rayan:76:19:77:68:78:42:78;David:75:30:74:70:78:45:76;Adson:76:25:73:74:81:42:66;Alex Teixeira:74:36:74:74:74:45:68;Emerson Rodríguez:73:24:72:68:79:38:68;Jean David:73:32:72:72:75:40:68",

  gre:
    "G|Agustín Marchesín:79:37:25:70:40:80:78;Rafael Cabral:75:35:20:65:38:75:74;Caíque:73:28:20:64:35:73:74" +
    ";D|Walter Kannemann:77:34:38:60:48:80:83;Rodrigo Ely:75:32:38:62:50:77:80;João Pedro:76:29:56:74:77:74:76;Reinaldo:76:36:62:76:72:73:76;Jemerson:75:33:38:64:52:77:78;Gustavo Martins:75:23:40:64:55:77:78;Mayk:73:26:50:70:75:72:73;Natã:72:24:35:60:50:74:75" +
    ";M|Mathías Villasanti:80:29:68:81:78:81:83;Franco Cristaldo:79:29:78:82:80:60:72;Edenilson:76:36:72:78:75:72:74;Dodi:75:29:60:76:74:76:78;Pepê:75:27:66:78:75:72:72;Monsalve:76:22:74:78:78:58:72;Du Queiroz:74:26:62:74:73:74:76;Ronald:73:22:60:72:70:76:78" +
    ";F|Martin Braithwaite:81:34:83:76:78:48:82;Yeferson Soteldo:79:28:74:79:86:40:64;Cristian Pavón:78:29:77:76:80:48:75;Diego Costa:77:37:80:70:70:50:84;Alexander Aravena:75:23:75:72:78:40:70;Nathan Fernandes:74:20:73:68:80:35:68;Matías Arezo:75:23:77:68:75:40:76",

  flu:
    "G|Fábio:82:45:25:72:40:83:78;Vitor Eudes:72:27:20:62:35:72:70;Gustavo Ramalho:68:23:20:58:32:68:66" +
    ";D|Thiago Silva:85:41:48:78:65:88:78;Ignácio:77:29:40:64:52:79:82;Samuel Xavier:76:35:54:74:73:75:74;Diogo Barbosa:75:33:52:74:75:73:73;Gabriel Fuentes:75:28:52:72:76:74:75;Thiago Santos:74:36:45:68:55:76:80;Manoel:74:35:38:62:50:76:78;Guga:74:27:52:73:75:73:72" +
    ";M|Jhon Arias:85:28:83:85:87:65:78;Ganso:79:36:74:88:78:48:62;Facundo Bernal:77:22:60:78:74:79:80;Martinelli:77:24:68:79:76:76:77;Nonato:75:27:68:76:75:73:74;Lima:75:29:72:76:75:70:74;Victor Hugo:74:21:70:76:76:65:72;Renato Augusto:75:37:76:83:74:52:64" +
    ";F|Germán Cano:83:38:86:68:70:42:78;Keno:76:36:74:74:80:40:66;Kevin Serna:77:28:75:74:82:45:74;Kauã Elias:77:19:78:68:78:40:75;John Kennedy:75:23:77:68:78:42:76;Lelê:74:28:75:64:75:40:78;Jan Lucumí:72:21:71:66:76:38:68",

  for:
    "G|João Ricardo:79:37:25:68:40:81:78;Santos:76:35:20:66:38:76:75;Maurício Kozlinski:72:34:20:60:35:72:70" +
    ";D|Emanuel Brítez:77:33:45:68:58:79:80;Benjamin Kuscevic:76:29:40:65:55:78:78;Tinga:76:32:55:73:76:75:76;Bruno Pacheco:76:33:55:75:76:74:75;Titi:75:37:38:62:50:77:80;Eros Mancuso:75:26:52:72:76:74:75;Felipe Jonatan:74:27:54:73:75:72:73;Tomás Cardona:74:29:38:62:52:75:77" +
    ";M|Tomás Pochettino:78:29:75:81:79:65:72;Hércules:77:25:70:78:76:77:79;Emmanuel Martínez:76:31:70:78:78:68:74;Lucas Sasha:75:35:60:75:72:77:78;Zé Welison:75:30:62:74:70:78:82;Matheus Rossetto:74:29:68:76:74:72:74;Pol Fernández:76:34:70:80:74:74:74;Calebe:75:25:74:77:78:55:68" +
    ";F|Juan Martín Lucero:80:34:82:74:75:45:78;Moisés:79:29:78:74:83:45:78;Yago Pikachu:79:33:79:77:78:60:72;Marinho:77:35:76:73:80:45:72;Breno Lopes:75:30:75:70:78:45:76;Renato Kayzer:75:29:76:68:72:42:78;Kervin Andrade:75:20:74:76:80:42:68",

  rbb:
    "G|Cleiton:80:28:25:72:42:81:80;Lucão:72:25:20:62:35:72:70;Fabrício:70:24:20:60:35:70:68" +
    ";D|Luan Cândido:76:25:62:74:76:75:78;Pedro Henrique:76:30:38:64:55:78:80;Andrés Hurtado:75:24:52:72:78:74:75;Eduardo Santos:75:28:38:62:52:77:79;Nathan Mendes:75:24:52:72:78:74:75;Douglas Mendes:74:21:38:62:54:76:76;Lucas Cunha:74:28:38:62:52:75:76;Guilherme:73:22:50:70:74:72:74" +
    ";M|Lucas Evangelista:78:30:74:81:78:72:76;Jadsom:76:24:60:76:74:78:80;Lincoln:76:27:75:78:78:60:70;Matheus Fernandes:75:27:62:77:74:76:76;Eric Ramires:75:25:68:76:76:72:74;Raul:74:29:58:75:70:76:76;Gustavinho:73:21:68:74:76:55:68;Jhon Jhon:74:23:72:76:77:58:70" +
    ";F|Eduardo Sasha:78:33:79:74:75:50:76;Thiago Borbas:77:23:79:68:74:42:80;Henry Mosquera:76:24:73:71:84:40:68;Vitinho:75:26:75:72:80:40:70;Sorriso:74:25:73:70:78:42:70;Vinicinho:73:21:72:68:78:38:68;Talisson:73:23:74:66:74:40:74",

  san:
    "G|Gabriel Brazão:78:25:25:68:40:80:78;João Paulo:76:30:25:68:38:78:78;Diógenes:70:24:20:60:35:70:68" +
    ";D|Gil:77:38:40:62:48:79:82;Luan Peres:77:31:42:66:55:79:80;JP Chermont:76:20:52:73:78:74:74;Gonzalo Escobar:75:28:50:72:76:74:75;Hayner:74:30:52:72:76:73:74;Kevyson:73:22:50:70:75:72:73;Jair Cunha:74:21:38:62:52:76:76;Alex Nascimento:72:26:36:60:50:74:75" +
    ";M|Giuliano:78:35:76:81:76:62:68;Diego Pituca:77:33:68:79:75:76:78;João Schmidt:76:32:65:80:72:77:78;Tomás Rincón:75:38:58:75:68:78:80;Serginho:74:30:72:76:76:58:68;Sandry:73:23:62:75:74:73:72;Hyan:72:21:64:73:73:70:72;Patrick:74:33:70:75:74:68:78" +
    ";F|Guilherme:79:30:78:76:81:45:72;Wendel Silva:76:25:78:68:74:42:78;Willian Bigode:75:39:77:72:72:45:70;Rómulo Otero:76:33:77:76:77:48:68;Pedrinho:75:26:73:74:80:40:66;Laquintana:74:26:72:68:81:38:68;Luca Meirelles:72:19:73:64:74:35:70",

  vit:
    "G|Lucas Arcanjo:78:27:25:68:40:80:78;Muriel:73:38:20:64:35:74:72;Fintelman:69:24:20:58:32:69:68" +
    ";D|Wagner Leonardo:77:26:45:68:55:79:82;Nerís:75:33:38:62:50:77:78;Willean Lepo:75:28:52:72:77:74:76;Lucas Esteves:75:25:55:73:78:74:75;Camutanga:74:32:38:60:50:76:78;Edu:73:25:38:60:50:75:76;Raúl Cáceres:74:34:50:72:72:74:74;PK:73:24:52:70:74:72:74" +
    ";M|Matheuzinho:77:27:76:78:80:58:70;Willian Oliveira:76:32:60:76:70:78:82;Luan Santos:75:26:62:76:72:77:80;Ricardo Ryller:74:31:62:74:72:75:76;Machado:74:29:65:76:74:73:74;Jean Mota:74:32:72:78:73:58:68;Ronald:73:23:62:73:73:72:74;Pablo:72:21:65:74:74:60:68" +
    ";F|Alerrandro:77:26:79:68:72:42:78;Gustavo Mosquito:76:28:74:73:81:40:68;Janderson:75:26:73:70:82:40:68;Carlos Eduardo:74:29:73:70:78:40:70;Osvaldo:74:38:73:74:75:42:65;Zé Hugo:73:26:72:68:78:42:70;Fabrício:72:24:73:65:72:38:74",

  cfc:
    "G|Pedro Morisco:78:22:25:70:42:80:78;Gabriel Leite:72:37:20:62:35:72:70;Benassi:69:21:20:58:32:69:68" +
    ";D|Bruno Melo:76:33:48:68:55:77:80;Maurício Antônio:75:34:38:62:50:77:78;Natanael:75:24:52:72:78:74:75;Jamerson:75:27:54:73:77:73:74;Marcelo Benevenuto:74:30:38:60:50:76:78;Thalisson Gabriel:73:24:38:60:52:75:76;Jhonny:72:23:50:70:74:71:72;Angelo:71:22:48:68:72:70:72" +
    ";M|Sebastián Gómez:77:29:70:78:76:77:78;Josué:76:35:74:80:76:62:70;Vini Paulista:75:24:66:76:75:74:76;Matheus Frizzo:76:27:75:77:76:65:72;Morelli:74:28:60:74:72:76:77;Geovane Meurer:73:23:64:74:74:72:72;Bernardo:72:22:66:73:74:60:68;Yago:72:22:68:73:74:60:68" +
    ";F|Lucas Ronier:77:21:76:75:82:45:70;Robson:76:34:77:72:76:48:76;Júnior Brumado:75:26:77:66:70:40:80;Éryc Castillo:74:31:73:70:80:40:68;Figueiredo:74:24:74:70:77:45:74;Brandão:73:21:74:64:72:38:76;Wesley Pomba:72:23:72:68:77:38:68",

  spo:
    "G|Caíque França:77:31:25:68:40:79:78;Denis:72:38:20:62:35:72:70;Thiago Couto:71:27:20:60:35:71:70" +
    ";D|Rafael Thyere:76:33:38:62:50:78:80;Chico:75:27:40:64:52:77:78;Igor Cariús:75:32:52:72:76:74:76;Felipinho:74:28:54:72:77:73:74;Alisson Cassiano:73:31:36:60:48:75:76;Lucas Ramon:73:31:50:70:73:73:74;Dalbert:73:32:52:72:74:72:72;Helibelton Palacios:73:33:50:70:73:74:74" +
    ";M|Lucas Lima:77:35:72:82:76:55:65;Fabricio Domínguez:77:27:72:76:77:74:80;Felipe:75:32:60:76:72:77:78;Pedro Vilhena:74:23:72:76:77:58:68;Julián Fernández:74:30:62:75:72:76:77;Fabinho:74:39:60:74:68:76:76;Luciano Duque:73:24:68:74:74:60:70;Titi Ortiz:74:33:73:76:75:55:68" +
    ";F|Gustavo Coutinho:76:27:78:68:74:42:78;Chrystian Barletta:76:24:75:74:80:45:70;Zé Roberto:76:32:78:68:72:42:80;Lenny Lobato:74:24:73:70:78:40:70;Wellington Silva:74:33:73:72:78:40:68;Romarinho:73:31:73:68:76:38:68;Dieguinho:71:21:72:65:75:35:68",

  cea:
    "G|Bruno Ferreira:76:31:25:68:40:78:78;Richard:72:34:20:62:35:72:70;Keiller:72:28:20:62:35:72:70" +
    ";D|David Ricardo:76:23:40:64:55:78:78;Matheus Felipe:75:27:38:62:52:77:78;Rafael Ramos:75:31:52:73:76:74:75;Matheus Bahia:75:26:54:73:77:73:74;Éder:74:29:38:60:50:76:77;Ramon Menezes:73:30:38:60:50:75:76;Raí Ramos:73:31:50:71:74:73:74;Eric:72:24:50:70:74:71:72" +
    ";M|Lucas Mugni:76:34:72:79:76:62:70;Lourenço:76:28:72:77:76:72:75;Richardson:75:34:58:74:70:78:80;De Lucca:74:25:60:76:72:76:76;Andrey:74:27:64:75:73:74:76;Recalde:73:33:72:76:74:55:68;Jean Irmer:73:31:58:72:68:76:78;Bruninho:73:25:72:74:76:55:68" +
    ";F|Erick Pulga:78:25:77:74:83:42:70;Aylon:76:33:77:70:74:45:74;Saulo Mineiro:75:28:76:68:78:42:80;Facundo Barceló:75:32:77:66:70:40:76;Facundo Castro:74:29:73:72:78:40:68;Lucas Rian:73:25:73:68:78:38:68;Talisson:72:23:73:65:73:38:72",

  juv:
    "G|Gabriel:76:33:25:68:40:78:77;Mateus Claus:72:31:20:62:35:72:70;Mário:69:22:20:58:32:69:68" +
    ";D|Danilo Boza:76:27:42:66:55:78:79;Zé Marcos:75:32:38:62:50:77:78;João Lucas:75:27:54:72:77:74:75;Alan Ruschel:74:36:55:74:70:72:72;Lucas Freitas:74:25:38:62:52:76:77;Rodrigo Sam:73:30:38:60:50:75:76;Ewerthon:73:24:50:70:75:72:73;Da Rocha:71:22:48:68:72:70:72" +
    ";M|Jadson:76:34:65:78:74:75:78;Nenê:76:44:78:82:72:48:60;Caique:75:29:60:76:72:77:80;Jean Carlos:75:33:74:78:76:58:68;Mandaca:74:24:62:74:72:75:76;Ronaldo:74:28:60:74:70:76:77;Thiaguinho:73:27:62:73:72:74:74;Peixoto:72:22:64:72:73:68:70" +
    ";F|Gilberto:77:36:80:68:70:42:78;Lucas Barbosa:77:24:78:72:78:52:78;Ronnie Carrillo:75:29:77:66:72:40:78;Erick Farias:74:28:74:70:77:42:72;Gabriel Taliari:75:28:76:70:75:45:74;Marcelinho:73:23:73:68:78:38:68;Diego Gonçalves:73:31:73:70:75:40:70",
};

export const strip = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toLowerCase();

/* ------------------------- RNG DETERMINÍSTICO ------------------------- */

export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = [
  "Lucas", "Gabriel", "Matheus", "Pedro", "Rafael", "Felipe", "Bruno", "Thiago", "Gustavo", "Vitor",
  "João", "Caio", "Diego", "André", "Rodrigo", "Leandro", "Igor", "Renan", "Wesley", "Kauã",
  "Henrique", "Daniel", "Murilo", "Eduardo", "Samuel", "Luan", "Danilo", "Marcos", "Fabrício", "Juninho",
  "Davi", "Arthur", "Breno", "Ruan", "Yuri", "Alan", "Douglas", "Willian", "Everton", "Jean",
];
const LAST = [
  "Silva", "Santos", "Oliveira", "Souza", "Lima", "Pereira", "Costa", "Ferreira", "Rodrigues", "Almeida",
  "Nascimento", "Carvalho", "Gomes", "Martins", "Araújo", "Ribeiro", "Barbosa", "Rocha", "Moraes", "Teixeira",
  "Cardoso", "Mendes", "Freitas", "Batista", "Vieira", "Moura", "Cavalcanti", "Dias", "Castro", "Campos",
];
const NICK = [
  "Bahia", "Paulista", "Mineiro", "Baiano", "Gaúcho", "Neto", "Júnior", "Índio", "Pará", "Capixaba",
  "Tinga", "Biro", "Dudu", "Pepê", "Kaká", "Didi", "Tiquinho", "Zezinho", "Nenê", "Paulinho",
];

export function generateName(rand: () => number): string {
  const r = rand();
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
  if (r < 0.18) return pick(NICK);
  if (r < 0.35) return `${pick(FIRST)} ${pick(NICK)}`;
  return `${pick(FIRST)} ${pick(LAST)}`;
}

export function randInt(rand: () => number, min: number, max: number): number {
  return min + Math.floor(rand() * (max - min + 1));
}

/** Gera atributos condizentes com a posição e overall do jogador */
export function generateAttrs(pos: Pos, ovr: number, rand: () => number = Math.random): PlayerAttributes {
  const v = (base: number, spread = 6) => Math.max(30, Math.min(99, Math.round(base + (rand() - 0.5) * spread * 2)));

  if (pos === "G") {
    return {
      fin: v(25, 6),
      pas: v(ovr * 0.8, 8),
      dri: v(40, 6),
      def: v(ovr, 4),
      phy: v(ovr * 0.95, 6),
    };
  }
  if (pos === "D") {
    return {
      fin: v(ovr * 0.55, 10),
      pas: v(ovr * 0.85, 8),
      dri: v(ovr * 0.8, 8),
      def: v(ovr, 4),
      phy: v(ovr * 0.98, 5),
    };
  }
  if (pos === "M") {
    return {
      fin: v(ovr * 0.85, 8),
      pas: v(ovr, 4),
      dri: v(ovr * 0.95, 5),
      def: v(ovr * 0.85, 8),
      phy: v(ovr * 0.9, 6),
    };
  }
  // Atacante (F)
  return {
    fin: v(ovr, 4),
    pas: v(ovr * 0.85, 8),
    dri: v(ovr * 0.95, 5),
    def: v(ovr * 0.5, 10),
    phy: v(ovr * 0.92, 7),
  };
}

const B_SHAPE: Record<Pos, number> = { G: 3, D: 8, M: 8, F: 7 };

function generatedSquad(clubId: string): Record<Pos, { name: string; ovr: number; age: number; attrs: PlayerAttributes }[]> {
  const rand = mulberry32(hashStr(`squad:${clubId}`));
  const out: Record<Pos, { name: string; ovr: number; age: number; attrs: PlayerAttributes }[]> = { G: [], D: [], M: [], F: [] };
  (Object.keys(B_SHAPE) as Pos[]).forEach((pos) => {
    for (let i = 0; i < B_SHAPE[pos]; i++) {
      const star = i === 0 && rand() < 0.7;
      const ovr = star ? randInt(rand, 73, 78) : randInt(rand, 63, 73);
      const age = randInt(rand, 18, 34);
      const attrs = generateAttrs(pos, ovr, rand);
      out[pos].push({ name: generateName(rand), ovr, age, attrs });
    }
    out[pos].sort((a, b) => b.ovr - a.ovr);
  });
  return out;
}

/* -------------------------------- CATÁLOGO -------------------------------- */

export interface Catalog {
  players: Record<string, Player>;
  byPos: Record<Pos, string[]>;
  byDivPos: Record<Division, Record<Pos, string[]>>;
  total: number;
}

let cached: Catalog | null = null;

export function getCatalog(): Catalog {
  if (cached) return cached;
  const players: Record<string, Player> = {};
  const byPos: Record<Pos, string[]> = { G: [], D: [], M: [], F: [] };
  const byDivPos: Record<Division, Record<Pos, string[]>> = {
    A: { G: [], D: [], M: [], F: [] },
    B: { G: [], D: [], M: [], F: [] },
  };
  const usedIds = new Set<string>();

  const add = (
    clubId: string,
    division: Division,
    name: string,
    pos: Pos,
    ovr: number,
    age: number,
    attrs?: PlayerAttributes
  ) => {
    let id = `${clubId}-${strip(name)}`;
    let i = 2;
    while (usedIds.has(id)) id = `${clubId}-${strip(name)}${i++}`;
    usedIds.add(id);

    const finalAttrs = attrs ?? generateAttrs(pos, ovr);
    players[id] = { id, name, pos, ovr, age, from: clubId, attrs: finalAttrs };
    byPos[pos].push(id);
    byDivPos[division][pos].push(id);
  };

  for (const club of CLUBS) {
    const raw = RAW[club.id];
    if (raw) {
      let pos: Pos = "G";
      for (const token of raw.split(";")) {
        let item = token;
        if (token.includes("|")) {
          const [p, rest] = token.split("|");
          pos = p as Pos;
          item = rest;
        }
        // formato: Nome:ovr[:idade:fin:pas:dri:def:phy]
        const parts = item.split(":");
        const name = parts[0];
        const ovr = Number(parts[1]);
        const age = parts[2] ? Number(parts[2]) : randInt(Math.random, 20, 33);
        let attrs: PlayerAttributes | undefined;
        if (parts.length >= 8) {
          attrs = {
            fin: Number(parts[3]),
            pas: Number(parts[4]),
            dri: Number(parts[5]),
            def: Number(parts[6]),
            phy: Number(parts[7]),
          };
        }
        add(club.id, club.division, name, pos, ovr, age, attrs);
      }
    } else {
      const squad = generatedSquad(club.id);
      (Object.keys(squad) as Pos[]).forEach((pos) =>
        squad[pos].forEach((p) => add(club.id, club.division, p.name, pos, p.ovr, p.age, p.attrs))
      );
    }
  }
  cached = { players, byPos, byDivPos, total: Object.keys(players).length };
  return cached;
}
