-- Create table for storing IoT device data
CREATE TABLE gasbird_data (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    device_data JSONB NOT NULL, -- Raw JSON data from IoT device
    received_at TIMESTAMP WITH TIME ZONE NOT NULL, -- When server received the data
    client_ip TEXT, -- IP address of the device
    user_agent TEXT, -- User agent of the device
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add an index on received_at for faster queries by time
CREATE INDEX idx_gasbird_data_received_at ON gasbird_data (received_at);

-- Add an index on device_data for faster JSON queries (optional)
CREATE INDEX idx_gasbird_data_device_data ON gasbird_data USING GIN (device_data);

-- Enable RLS (Row Level Security) if needed
ALTER TABLE gasbird_data ENABLE ROW LEVEL SECURITY;

-- Example policy to allow all operations (adjust based on your security needs)
CREATE POLICY "Allow all operations on gasbird_data" ON gasbird_data
    FOR ALL USING (true);