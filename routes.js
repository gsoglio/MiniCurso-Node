//APIs serão feitas aqui, com a lógica unificada, para facilitar a produção do código. Routes = Rotas. 

import { ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import express from "express";
import multer from "multer";
import { pdf } from "pdf-parse";
import fs from "fs";
import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";
import { MemoryVectorStore } from "langchain/vectorstores/memory";
import { ChatPromptTemplate } from "@langchain/core/prompts";


export const router = express.Router(); // router será usadado no main, será vinculado à aplicação. por isso, usamos o export.

router.post("/chat", async (req, resp) => { //quando o post path for acionado, será executada a lógica dentro desta função. 
    const model = new ChatGoogleGenerativeAI({ //criando uma instancia da classe do modelo gemini.
        model: "gemini-2.0-flash",
        apiKey: process.env.GOOGLE_API_KEY,
        temperature: 0, //define a criatividade (maior ou menor) da resposta. 
    });


    const response = await model.invoke(  // usando o await pois o retorno é assíncrono. invoke é o parâmetro de prompt. 
        "Conte uma piada sobre gatos."
    );

    console.log(response);
    resp.status(200).send(); //200 - padrão de códigos 200 = sucesso. 

});

const upload = multer({ dest: 'uploads/' });

router.post("/summarize", upload.single("file"), async (req, resp) => {

    const buffer = fs.readFileSync(req.file.path);

    const data = await pdf(buffer);

    console.log(data.text);
    resp.status(200).send();

    const documentText = data.text;

    const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 1000,
        chunkOverlap: 200,
    });


    const docs = await splitter.createDocuments([documentText]);

    const embeddings = new GoogleGenerativeAIEmbeddings({ //vai trasnformar o texto em vetores de numeros para a AI interpretar

        model: "gemini-embedding-001",
        apiKey: process.env.GOOGLE_API_KEY,
    });

    const vectorStore = await MemoryVectorStore.fromDocuments(
        docs, embeddings,
    );

    const retriver = vectorStore.asRetriever({
        k: 5,
    });

    const relevantDocs = await retriver.invoke(  // vai selecionar apenas os textos que estão relacionnados ao meu prompt, para economizar tokens. 
        "Extraia um JSON com o proejto, materiais, custo estimado e riscos."
    );
    
    const context = relevantDocs.map(d => d.pageContent).join("\n\n");
    
    const model = new ChatGoogleGenerativeAI({
        model: "gemini-2.0-flash",
        apiKey: process.env.GOOGLE_API_KEY,

    });
    
    const prompt = ChatPromptTemplate.fromMessages([
        {role: "System", content: `Você é um assistente que extrai dados estuturados de especificações de construção. Retorne sempre um JSON válido.`},
        {role: "human", content: `Aqui está o contexto mais relevante extraído do PDF: \n\n\{context}. Extraia com JSON com: 'projeto, materiais, custo estimado'`},
        
    ]);

        const chain = prompt.pipe(model);
        
        const response = await chain.invoke({
            context, // context: context (variável com o nome da propriedade, pode ser escrita apenas uma vez.)
        });


        console.log(response.content.trim())

        resp.status(200).send();

});



