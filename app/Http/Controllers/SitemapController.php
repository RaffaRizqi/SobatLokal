<?php

namespace App\Http\Controllers;

use App\Models\UmkmProfile;
use Illuminate\Http\Response;

class SitemapController extends Controller
{
    public function index(): Response
    {
        $now = now()->toW3cString();
        $profiles = UmkmProfile::query()
            ->select(['slug', 'updated_at'])
            ->orderBy('id')
            ->get();

        $urls = [
            [
                'loc' => route('home'),
                'lastmod' => $now,
                'changefreq' => 'daily',
                'priority' => '1.0',
            ],
            [
                'loc' => route('favorites'),
                'lastmod' => $now,
                'changefreq' => 'weekly',
                'priority' => '0.6',
            ],
        ];

        foreach ($profiles as $profile) {
            $urls[] = [
                'loc' => storefront_url($profile),
                'lastmod' => ($profile->updated_at ?? now())->toW3cString(),
                'changefreq' => 'daily',
                'priority' => '0.8',
            ];
        }

        $xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
        $xml .= "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";

        foreach ($urls as $item) {
            $loc = htmlspecialchars($item['loc'], ENT_XML1 | ENT_QUOTES, 'UTF-8');
            $lastmod = htmlspecialchars($item['lastmod'], ENT_XML1 | ENT_QUOTES, 'UTF-8');
            $xml .= "  <url>\n";
            $xml .= "    <loc>{$loc}</loc>\n";
            $xml .= "    <lastmod>{$lastmod}</lastmod>\n";
            $xml .= "    <changefreq>{$item['changefreq']}</changefreq>\n";
            $xml .= "    <priority>{$item['priority']}</priority>\n";
            $xml .= "  </url>\n";
        }

        $xml .= '</urlset>';

        return response($xml, 200, [
            'Content-Type' => 'application/xml; charset=UTF-8',
        ]);
    }
}
