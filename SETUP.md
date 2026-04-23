# HireBoard Setup Guide

## Database Schema Setup

The database schema for HireBoard is defined in `/scripts/01_create_schema.sql`.

### To Initialize the Database:

1. **In Supabase Dashboard:**
   - Go to your Supabase project
   - Navigate to **SQL Editor**
   - Create a new query
   - Copy the entire contents of `/scripts/01_create_schema.sql`
   - Paste into the SQL Editor
   - Click **Run**

2. **Create Storage Bucket for Resumes:**
   - Go to **Storage** in your Supabase dashboard
   - Click **Create a new bucket**
   - Name it `resumes`
   - Set it to **Private**
   - Click **Create bucket**

3. **Add RLS Policy to Storage Bucket:**
   - Go to the `resumes` bucket
   - Click **Policies**
   - Add a policy allowing org members to upload and download their own org's resumes

## Environment Variables

Make sure you have these in your `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

These will be automatically set when you connect your Supabase integration in v0.

## Next Steps

After running the schema:
1. Start the dev server: `pnpm dev`
2. Navigate to signup to create your first organization
3. Invite team members to your organization
4. Start managing candidates in your hiring pipeline!
