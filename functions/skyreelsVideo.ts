import { createClientFromRequest } from "npm:@base44/sdk@0.8.31";

Deno.serve(async (req) => {
  const body = await req.json();
  const action = body.action || "submit";
  const apiKey = Deno.env.get("SKYREELS_API_KEY");

  if (!apiKey) {
    return new Response(JSON.stringify({ success: false, error: "SkyReels API key not configured" }), { headers: { "Content-Type": "application/json" } });
  }

  const BASE_URL = "https://api-gateway.skyreels.ai";

  try {
    if (action === "text2video") {
      // === TEXT TO VIDEO ===
      const response = await fetch(`${BASE_URL}/api/v1/video/text2video/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: apiKey,
          prompt: body.prompt,
          duration: body.duration || 5,
          aspect_ratio: body.aspect_ratio || "16:9",
          sound: body.sound || false,
          mode: body.mode || "std"
        })
      });

      const data = await response.json();
      return new Response(JSON.stringify({ success: response.ok, data }), { headers: { "Content-Type": "application/json" } });

    } else if (action === "image2video") {
      // === IMAGE TO VIDEO ===
      const requestBody = {
        api_key: apiKey,
        prompt: body.prompt,
        first_frame_image: body.first_frame_image,
        duration: body.duration || 5,
        sound: body.sound || false,
        mode: body.mode || "std"
      };

      if (body.end_frame_image) requestBody.end_frame_image = body.end_frame_image;
      if (body.aspect_ratio) requestBody.aspect_ratio = body.aspect_ratio;

      const response = await fetch(`${BASE_URL}/api/v1/video/image2video/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody)
      });

      const data = await response.json();
      return new Response(JSON.stringify({ success: response.ok, data }), { headers: { "Content-Type": "application/json" } });

    } else if (action === "omni") {
      // === OMNI (multi-reference) ===
      const requestBody = {
        api_key: apiKey,
        prompt: body.prompt,
        mode: body.mode || "std"
      };

      if (body.ref_images) requestBody.ref_images = body.ref_images;
      if (body.ref_videos) requestBody.ref_videos = body.ref_videos;
      if (body.duration) requestBody.duration = body.duration;
      if (body.aspect_ratio) requestBody.aspect_ratio = body.aspect_ratio;
      if (body.sound !== undefined) requestBody.sound = body.sound;

      const response = await fetch(`${BASE_URL}/api/v1/video/omni-video/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody)
      });

      const data = await response.json();
      return new Response(JSON.stringify({ success: response.ok, data }), { headers: { "Content-Type": "application/json" } });

    } else if (action === "status") {
      // === CHECK TASK STATUS ===
      const taskType = body.task_type || "text2video";
      const taskId = body.task_id;
      
      if (!taskId) {
        return new Response(JSON.stringify({ success: false, error: "task_id required" }), { headers: { "Content-Type": "application/json" } });
      }

      const response = await fetch(`${BASE_URL}/api/v1/video/${taskType}/task/${taskId}?api_key=${apiKey}`);
      const data = await response.json();
      return new Response(JSON.stringify({ success: response.ok, data }), { headers: { "Content-Type": "application/json" } });

    } else {
      return new Response(JSON.stringify({
        success: false,
        error: "Invalid action. Use: text2video, image2video, omni, or status",
        docs: {
          text2video: { prompt: "string", duration: "3-15", aspect_ratio: "16:9|4:3|1:1|9:16|3:4", sound: "bool", mode: "std" },
          image2video: { prompt: "string", first_frame_image: "url", duration: "3-15", sound: "bool", mode: "std" },
          omni: { prompt: "string", ref_images: "array", ref_videos: "array", duration: "3-15", mode: "std" },
          status: { task_id: "string", task_type: "text2video|image2video|omni-video" }
        }
      }), { headers: { "Content-Type": "application/json" } });
    }
  } catch (error) {
    return new Response(JSON.stringify({ success: false, error: error.message }), { headers: { "Content-Type": "application/json" } });
  }
});
