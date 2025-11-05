const cds = require('@sap/cds');
const axios = require('axios');

module.exports = cds.service.impl(async function () {

    this.on('READ', 'NearEarthObjects', async (req) => {
        try {
            // ✅ Read API URL and Key from environment
            const apiUrl = process.env.NASA_API_URL;
            const apiKey = process.env.NASA_API_KEY;

            const startDate = '2025-06-01';
            const endDate = '2025-06-08';

            // Build full request URL (no key in query)
            const nasaURL = `${apiUrl}/neo/rest/v1/feed?start_date=${startDate}&end_date=${endDate}`;

            // ✅ Call API with header-based key
            const response = await axios.get(nasaURL, {
                headers: {
                    'x-api-key': apiKey,
                    'Accept': 'application/json'
                }
            });

            const nearEarthObjects = response.data.near_earth_objects;
            const results = [];

            // Extract and format NEO data
            for (const date in nearEarthObjects) {
                for (const neo of nearEarthObjects[date]) {
                    results.push({
                        id: neo.id,
                        name: neo.name,
                        is_potentially_hazardous_asteroid: neo.is_potentially_hazardous_asteroid,
                        nasa_jpl_url: neo.nasa_jpl_url,
                        kilometers_per_hour: neo.close_approach_data[0]?.relative_velocity?.kilometers_per_hour || 'N/A'
                    });
                }
            }

            return results;

        } catch (error) {
            console.error('❌ NASA API Fetch Error:', error.message);
            req.error(500, 'An error occurred while fetching data from NASA API.');
        }
    });
});
