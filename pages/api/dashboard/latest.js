import { isAuthenticated } from '../../../lib/auth';
import { supabase } from '../../../lib/supabase';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    // Check authentication
    if (!isAuthenticated(req, res)) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized'
      });
    }

    try {
      // Get the latest record
      const { data: latestData, error: latestError } = await supabase
        .from('gasbird_data')
        .select('*')
        .order('received_at', { ascending: false })
        .limit(1);

      if (latestError) {
        console.error('Error fetching latest data:', latestError);
        return res.status(500).json({
          success: false,
          error: 'Database error'
        });
      }

      // Get total count
      const { count, error: countError } = await supabase
        .from('gasbird_data')
        .select('*', { count: 'exact', head: true });

      if (countError) {
        console.error('Error fetching count:', countError);
      }

      const response = {
        success: true,
        data: latestData && latestData.length > 0 ? latestData[0] : null,
        totalRecords: count || 0
      };

      return res.status(200).json(response);
    } catch (error) {
      console.error('Error in getLatestData:', error);
      return res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}