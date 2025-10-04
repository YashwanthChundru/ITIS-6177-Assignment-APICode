export const handler = async (event) => {   
					  // TODO implement   
					  const keyword = event?.queryStringParameters?.keyword;   
					  if (!keyword) {     
							  return { statusCode: 400, headers: { 'Content-Type': 'text/plain' }, body: 'Missing query parameter: keyword' };   
							}   
					  const MY_NAME = 'Yashwanth Kumar Chundru';   
					  const response = {     statusCode: 200,     headers: { 'Content-Type': 'text/plain' },     body: `${MY_NAME} says ${keyword}`   };   
			   	          return response; 
};
