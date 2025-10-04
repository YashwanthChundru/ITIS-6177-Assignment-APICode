const express = require('express'); 
const app = express(); 
const port = 3000;
const axios = require('axios'); 
require('dotenv').config();

const FUNCTION_URL = process.env.FUNCTION_URL;
const clean = (v) => String(v ?? '').replace(/[\r\n\t]/g, '').trim(); 
const digitsOnly = (v) => clean(v).replace(/\D+/g, ''); 
const isLen = (s, max) => clean(s).length > 0 && clean(s).length <= max; 


const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
const cors = require('cors');

const options = {
	swaggerDefinition:{
	    info:{
	    	title: 'Sample API',
		version:'1.0.0',
		description: 'API Testing'
	    },
	    host: '174.138.73.110:3000',
	    basePath: '/',
	},
	apis:[__filename],
};
const specs = swaggerJsdoc(options);

app.use('/docs', swaggerUi.serve, swaggerUi.setup(specs));
app.use(cors());
 
const mariadb = require('mariadb'); 
const pool = mariadb.createPool({ 
	host: 'localhost', 
	user: 'root', 
	password: 'root', 
	database: 'sample', 
	port: 3306, 
	connectionLimit: 5 
});

/**  
* @swagger  
* /say:  
*   get:  
*     summary: Say something with your name  
*     description: >  
*       Forwards the query parameter `keyword` to the Lambda function.  
*       Returns a plain text response like `"Yashwanth says hello"`.  
*     parameters:  
*       - in: query  
*         name: keyword  
*         required: true  
*         schema:  
*           type: string  
*         description: The word or phrase you want the function to say.  
*         example: hello  
*     responses:  
*       200:  
*         description: Successful response with your name and keyword  
*         content:  
*           text/plain:  
*             schema:  
*               type: string  
*               example: Yashwanth says hello  
*       400:  
*         description: Missing query parameter  
*         content:  
*           text/plain:  
*             schema:  
*               type: string  
*               example: Missing query parameter: keyword  
*       502:  
*         description: Error calling function  
*         content:  
*           text/plain:  
*             schema:  
*               type: string  
*               example: Error calling function  
*/
app.get('/say', async (req, res) => {   
					const keyword = req.query.keyword;   
					if (!keyword) {     
							return res.status(400).type('text/plain').send('Missing query parameter: keyword');   
						      }   
					try {     
						const r = await axios.get(FUNCTION_URL, { params: { keyword }, timeout: 5000 });     
					        res.status(200).type('text/plain').send(r.data);   
   					    } 
	                                catch (err) {     
						   	const code = err.response?.status || 502;     
							res.status(code).type('text/plain').send('Error calling function');   
						    } 
});

/**  
* @swagger  
* /companies:  
*   get:  
*     summary: List companies  
*     responses:  
*       '200':  
*         description: Object company containing array of company obj with all details of company   
*/
app.get('/companies', async (req, res) => {   
	let conn;   
	try {     
		conn = await pool.getConnection();     
		const rows = await conn.query(`SELECT * FROM company`);     
		res.status(200).json(rows);   
	    } 
	catch (e) {     
		    console.error('ERROR:/customers', e);     
		    res.status(500).json({ error: 'Internal Server Error' });   
	          } 
   	finally {     
	            if (conn) conn.release();   
		} 
}); 

/**  
* @swagger  
* /customers:  
*   get:  
*     summary: List customers  
*     responses:  
*       '200':  
*         description: Object customer containing array of customer obj with all details of the customers  
*/
app.get('/customers', async (req, res) => { 
	let conn; 
	try { 
		conn = await pool.getConnection(); 
		const rows = await conn.query(`SELECT * FROM customer`); 
		res.status(200).json(rows); 
	    } 
	catch (e) { 
		    res.status(500).json({ error: 'Internal Server Error' }); 
		  } 
        finally { 
                    if (conn) conn.release(); 
                } 
}); 

/**  
* @swagger  
* /customer/{code}:  
*   get:  
*     summary: List customer based on their CUST_CODE  
*     parameters:  
*       - in: path  
*         name: code  
*         required: true  
*         schema:  
*           type: string  
*         description: Customer CUST_CODE  
*     responses:  
*       '200':  
*         description: Object customer based on the cust code, with all details of that particular customer  
*         content:  
*           application/json:  
*             schema:  
*               type: object  
*       '404':  
*         description: Not Found  
*       '500':  
*         description: Internal Server Error  
*/
app.get('/customer/:code', async (req, res) => { 
	let conn; 
	try { 
		conn = await pool.getConnection(); 
		const rows = await conn.query(`SELECT * FROM customer WHERE CUST_CODE = ?`, [req.params.code]); 
		if (rows.length === 0) return res.status(404).json({ error: 'Not Found' }); 
		res.status(200).json(rows[0]); 
	    } 
	catch (e) { 
		    res.status(500).json({ error: 'Internal Server Error' }); 
	          } 
        finally { 
	            if (conn) conn.release(); 
                } 
}); 

/**  
* @swagger  
* /orders/by-customer/{custCode}:  
*   get:  
*     summary: List orders for a customer  
*     parameters:  
*       - in: path  
*         name: custCode  
*         required: true  
*         schema:  
*           type: string  
*         description: Customer CUST_CODE  
*     responses:  
*       '200':  
*         description: Array of orders for the given customer (may be empty)  
*         content:  
*           application/json:  
*             schema:  
*               type: array  
*               items:  
*                 type: object  
*/
app.get('/orders/by-customer/:custCode', async (req, res) => { 
	let conn; 
	try { 
		conn = await pool.getConnection();   
		const rows = await conn.query(`SELECT * FROM orders WHERE CUST_CODE = ?`, [req.params.custCode]); 
	        res.status(200).json(rows); 
            } 
        catch (e) { 
	            res.status(500).json({ error: 'Internal Server Error' }); 
                  } 
        finally { 
                    if (conn) conn.release(); 
                } 
});

/**  
* @swagger  
* /orders/{ordNum}:  
*   delete:  
*     summary: Delete an order by ORD_NUM  
*     parameters:  
*       - in: path  
*         name: ordNum  
*         required: true  
*         type: number  
*         description: Order number (ORD_NUM)  
*     responses:  
*       200: { description: Deleted }  
*       404: { description: Not Found }  
*       500: { description: Internal Server Error }  
*/ 
app.delete('/orders/:ordNum', async (req, res) => { 
						    const isOrdNum = v => /^\d{1,6}$/.test(String(v).trim());  
						    let conn;   
						    try {
							  if (!isOrdNum(req.params.ordNum)){     																			return res.status(400).json({ error: 'ordNum must be 1–6 digits' });												}     
							  conn = await pool.getConnection();     
							  const result = await conn.query('DELETE FROM `orders` WHERE `ORD_NUM` = ?', [req.params.ordNum]);
						          if (result.affectedRows === 0) return res.status(404).json({ error: 'Not Found' });     
							  res.status(200).json({ ordNum: req.params.ordNum, deleted: true });   
							} 
						    catch (e) {     
								res.status(500).json({ error: 'Internal Server Error' });   
						              } 
						    finally {     
								if (conn) conn.release();   
							    } 
});

/**  
* @swagger  
* /company/{companyId}:  
*   put:  
*     summary: Replace a company (name and city) by COMPANY_ID  
*     consumes:  
*       - application/json  
*     parameters:  
*       - in: path  
*         name: companyId  
*         required: true  
*         type: string  
*       - in: body  
*         name: body  
*         required: true  
*         schema:  
*           type: object  
*           required: [companyName, companyCity]  
*           properties:  
*             companyName: { type: string, example: "Akas Foods" }  
*             companyCity: { type: string, example: "Delhi" }  
*     responses:  
*       200: { description: Replaced }  
*       400: { description: Bad request }  
*       404: { description: Not Found }  
*       500: { description: Internal Server Error }  
*/
app.use(express.json());
app.use(express.urlencoded({ extended: true })); 
app.put('/company/:companyId', async (req, res) => {   
						      let conn;   
						      try {
							    const companyId = isLen(req.params.companyId,6);     
							    const companyName = clean(req.body?.companyName);     
							    const companyCity = clean(req.body?.companyCity);      
						            if (!companyId) return res.status(400).json({ error: 'invalid companyId' });     
							    if (!isLen(companyName, 25) || !isLen(companyCity, 25)) {       
															return res.status(400).json({ error: 'companyName/companyCity required, max 25 chars' });     
														     }     
							    conn = await pool.getConnection();     
							    const result = await conn.query('UPDATE `company` SET `COMPANY_NAME` = ?, `COMPANY_CITY` = ? WHERE `COMPANY_ID` = ?', [companyName, companyCity, req.params.companyId]);      
							    if (result.affectedRows === 0) return res.status(404).json({ error: 'Not Found' });     
							    res.status(200).json({ companyId: req.params.companyId, companyName, companyCity });   
						          } 
						      catch (e) {     
								  res.status(500).json({ error: 'Internal Server Error' });   
								} 
						      finally {     
								if (conn) conn.release();   
							      } 
});

/**  
* @swagger  
* /customer/{custId}:  
*   patch:  
*     summary: Update customer name by CUST_CODE  
*     consumes:  
*       - application/json  
*     parameters:  
*       - in: path  
*         name: custId  
*         required: true  
*         type: string  
*         description: Customer CUST_CODE  
*       - in: body  
*         name: body  
*         required: true  
*         schema:  
*           type: object  
*           required: [custName]  
*           properties:  
*             custName: { type: string, example: "Alice Smith" }  
*     responses:  
*       200: { description: Updated }  
*       404: { description: Not Found }  
*       500: { description: Internal Server Error }  
*/ 
app.patch('/customer/:custId', async (req, res) => {   
						     let conn;   
						     try {
							  const custId = isLen(req.params.custId,6);     
						          const custName = clean(req.body?.custName);     
							  if (!custId) return res.status(400).json({ error: 'invalid custId' });     
							  if (!isLen(custName, 40)) return res.status(400).json({ error: 'custName required, max 40 chars' });
     						          conn = await pool.getConnection();     
						          const result = await conn.query('UPDATE `customer` SET `CUST_NAME` = ? WHERE `CUST_CODE` = ?', [custName || null, req.params.custId]);     
							  if (result.affectedRows === 0) return res.status(404).json({ error: 'Not Found' });     
							  res.status(200).json({ custId: req.params.custId, custName });   
							 } 
						     catch (e) {     
						                res.status(500).json({ error: 'Internal Server Error' });   
				                               } 
						     finally {     
							       if (conn) conn.release();   
							     } 
});

/**  
* @swagger  
* /foods:  
*   post:  
*     summary: Create a food item  
*     consumes:  
*       - application/json  
*     parameters:  
*       - in: body  
*         name: body  
*         required: true  
*         schema:  
*           type: object  
*           required: [itemId, itemName]  
*           properties:  
*             itemId:    { type: string, example: "10" }  
*             itemName:  { type: string, example: "Chex Mix" }  
*             itemUnit:  { type: string, example: "Pcs" }  
*             companyId: { type: string, example: "18" }  
*     responses:  
*       201: { description: Food created }  
*       400: { description: Bad request }  
*       409: { description: Duplicate ITEM_ID }  
*       500: { description: Internal Server Error }  
*/ 
app.post('/foods', async (req, res) => {   
					 let conn;   
					 try {     
						const itemId = clean(req.body?.itemId,6);     
					        const itemName = clean(req.body?.itemName);     
					        const itemUnit = clean(req.body?.itemUnit);     
			                        const companyId = req.body?.companyId ? isLen(req.body.companyId,6) : null;      
						if (!itemId) return res.status(400).json({ error: 'invalid itemId or itemId should be max 6 digits' });     
						if (!isLen(itemName, 25)) return res.status(400).json({ error: 'itemName required, max 25 chars' });     
						if (itemUnit && !isLen(itemUnit, 5)) return res.status(400).json({ error: 'itemUnit max 5 chars' });          						      conn = await pool.getConnection();     
						await conn.query('INSERT INTO `foods` (`ITEM_ID`, `ITEM_NAME`, `ITEM_UNIT`, `COMPANY_ID`) VALUES (?, ?, ?, ?)', [String(itemId), itemName, itemUnit || null, companyId || null]);      
						res.status(201).json({ itemId, itemName, itemUnit: itemUnit || null, companyId: companyId || null });   
					     } 
					 catch (e) {     
				                     if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'ITEM_ID already exists' });     
						     res.status(500).json({ error: 'Internal Server Error' });   
                                                   } 
					 finally {     
						     if (conn) conn.release();   
						 } 
});

app.listen(port, () => { console.log(`Example app listening at http://localhost:${port}`); });
