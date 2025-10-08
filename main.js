import express from "express";
import { router } from "./routes.js";
import dotenv from "dotenv";


const app = express();
dotenv.config();

//a ordem importa, portanto é preciso declarar o json antes das rotas. 

app.use(express.json()); //como um tradutor, que manda estruturas json para que a api possa reocnhece-las. 


// como trazer as rotas que estão no router para o main: 
app.use(router);

app.listen(3000, () => {  //a execução da api será feita a partir do comando app.listen
    console.info(`servidor executando na porta 3000`); //função 
});

//api é um processo que será excutado a partir de um endereço url. 






