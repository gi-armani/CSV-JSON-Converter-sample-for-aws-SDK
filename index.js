import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';

const s3Client = new S3Client({});
const OUTPUT_BUCKET = 'gio-pdf-converter-output';

export const handler = async (event) => {
    console.log('abacaxi');
    console.log(`event: ${JSON.stringify(event)}`);

    for (const record of event.Records) {
        const sourceBucket = record.s3.bucket.name;
        const sourceKey = record.s3.object.key;
        const destinationKey = sourceKey.replace('.csv', '.json');

        try {
        // Retrieve CSV file from S3
        const csvContent = await getCSVFromS3(sourceBucket, sourceKey);

        // Convert CSV to JSON
        const jsonData = csvToJson(csvContent);

        // Upload JSON to destination bucket
        await uploadJsonToS3(destinationKey, jsonData);

        return {
            statusCode: 200,
            body: JSON.stringify({
                message: 'CSV converted to JSON successfully',
                source: `${sourceBucket}/${sourceKey}`,
                destination: `${OUTPUT_BUCKET}/${destinationKey}`,
            }),
        };
    } catch (error) {
        console.error('Error processing file:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: error.message }),
        };
    }
    }
};

async function getCSVFromS3(sourceBucket, sourceKey) {
    const getCommand = new GetObjectCommand({
            Bucket: sourceBucket,
            Key: sourceKey,
        });
    const response = await s3Client.send(getCommand);
    const csv = response.Body.transformToString();

    console.log(`String do csv puxado do S3: ${csv}`);
    return csv;
}

function csvToJson(csvContent) {
    const lines = csvContent.trim().split('\n');
    const headers = lines[0].split(',').map(h => h.trim());

    console.log(`Lines: ${lines}`);
    console.log(`Headers: ${headers}`);
    
    return lines.slice(1).map(line => {
        const values = line.split(',').map(v => v.trim());
        return headers.reduce((obj, header, index) => {
            obj[header] = values[index];
            return obj;
        }, {});
    });
}

async function uploadJsonToS3(destinationKey, content) {
    const putCommand = new PutObjectCommand({
        Bucket: OUTPUT_BUCKET,
        Key: destinationKey,
        Body: JSON.stringify(content, null, 2),
        ContentType: 'application/json',
    });
    await s3Client.send(putCommand);
}